<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Notification;
use App\Models\Subscription;
use App\Support\CurrentBusiness;
use App\Support\Monitor;
use App\Support\Session;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\OrderFixtures;
use Tests\TestCase;

class MonitorTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    private function feed(object $shop, string $query = ''): array
    {
        return $this->asUser($shop->owner)->getJson('/api/monitor/feed'.$query)->assertOk()->json('items');
    }

    private function sale(object $shop, $as = null, array $extra = [])
    {
        return $this->asUser($as ?? $shop->owner)->postJson('/api/invoices', $extra + ['customerName' => 'Walk-in', 'send' => true, 'payment' => ['method' => 'CASH'],
            'lines' => [['productId' => $shop->product->id, 'quantity' => 2, 'unitPrice' => 5000]]])->assertCreated();
    }

    private function watching(object $shop): array
    {
        return Notification::withoutGlobalScope('business')->where('business_id', $shop->business->id)->where('type', 'WATCH')->pluck('message')->all();
    }

    public function test_a_sale_and_its_payment_show_up_in_the_feed_with_who_did_it(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->sale($shop, $manager);

        $items = $this->feed($shop);
        $this->assertSame('SALE', $items[0]['type']);
        $this->assertSame(10000, $items[0]['amount']);
        $this->assertSame($manager->id, $items[0]['userId']);
        $this->assertStringContainsString('INV-0001', $items[0]['summary']);
    }

    public function test_a_big_discount_is_flagged_and_the_owner_is_told(): void
    {
        $shop = $this->shop();
        $this->sale($shop, null, ['discount' => 3000]); // 30% of 10,000

        $this->assertTrue($this->feed($shop, '?watch=1')[0]['watch']);
        $this->assertStringContainsString('30% discount', $this->watching($shop)[0]);
        $this->assertSame([$shop->owner->id], Notification::withoutGlobalScope('business')->where('type', 'WATCH')->pluck('target_user_id')->all());
        $this->sale($shop, null, ['discount' => 500]);
        $this->assertCount(1, $this->watching($shop));
    }

    public function test_voids_and_removed_payments_are_always_flagged(): void
    {
        $shop = $this->shop();
        $invoice = $this->asUser($shop->owner)->postJson('/api/invoices', ['customerName' => 'X', 'send' => true,
            'lines' => [['productId' => $shop->product->id, 'quantity' => 1, 'unitPrice' => 5000]]])->json();
        $pay = $this->asUser($shop->owner)->postJson("/api/invoices/{$invoice['id']}/payments", ['amount' => 2000, 'method' => 'CASH'])->json('payments.0.id');
        $this->asUser($shop->owner)->deleteJson("/api/invoices/{$invoice['id']}/payments/$pay")->assertOk();
        $this->asUser($shop->owner)->postJson("/api/invoices/{$invoice['id']}/void", ['reason' => 'Wrong customer'])->assertOk();

        $types = array_column($this->feed($shop, '?watch=1'), 'type');
        $this->assertSame(['VOID', 'PAYMENT_REMOVED'], $types);
        $this->assertCount(2, $this->watching($shop));
    }

    public function test_stock_taken_out_and_price_changes_are_recorded(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->postJson('/api/transactions/withdrawals', ['warehouseId' => $shop->warehouse->id, 'productId' => $shop->product->id,
            'quantity' => 3, 'reason' => 'Damaged'])->assertCreated();
        $this->asUser($shop->owner)->putJson("/api/products/{$shop->product->id}", ['name' => 'Rice', 'category' => 'Food', 'price' => 6000, 'unit' => 'bag'])->assertOk();

        $items = $this->feed($shop);
        $this->assertSame(['PRICE', 'WITHDRAWAL'], array_column($items, 'type'));
        $this->assertTrue($items[0]['watch']);
        $this->assertFalse($items[1]['watch']);
    }

    public function test_work_outside_opening_hours_by_the_team_is_flagged_but_not_the_owners(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->asUser($shop->owner)->putJson('/api/monitor/settings', ['opens' => '08:00', 'closes' => '18:00'])->assertOk();

        Carbon::setTestNow(Carbon::parse('2026-12-10 23:30', Monitor::TZ));
        $this->sale($shop, $manager);
        $this->sale($shop);
        Carbon::setTestNow(Carbon::parse('2026-12-10 12:00', Monitor::TZ));
        $this->sale($shop, $manager);

        $flagged = $this->feed($shop, '?watch=1');
        $this->assertCount(1, $flagged);
        $this->assertStringContainsString('outside opening hours', $flagged[0]['summary']);
        Carbon::setTestNow();
    }

    public function test_hours_that_run_past_midnight_work(): void
    {
        $shop = $this->shop();
        app(CurrentBusiness::class)->runFor($shop->business->id, function () {
            $s = Monitor::settings();
            $s->fill(['opens' => '18:00', 'closes' => '04:00']);
            $at = fn ($t) => Carbon::parse("2026-12-10 $t", Monitor::TZ);
            $this->assertFalse(Monitor::outsideHours($s, $at('23:00')));
            $this->assertFalse(Monitor::outsideHours($s, $at('02:00')));
            $this->assertTrue(Monitor::outsideHours($s, $at('12:00')));
        });
    }

    public function test_a_team_members_sign_in_is_logged_but_the_owners_is_not(): void
    {
        $shop = $this->shop();
        Session::start($shop->staff);
        Session::start($shop->owner);

        $logins = Activity::withoutGlobalScope('business')->where('business_id', $shop->business->id)->where('type', 'LOGIN')->pluck('user_id')->all();
        $this->assertSame([$shop->staff->id], $logins);
    }

    public function test_daily_summary_adds_up_the_day(): void
    {
        $shop = $this->shop(units: 10, threshold: 20);
        $this->sale($shop);
        $this->sale($shop);
        $invoice = $this->asUser($shop->owner)->postJson('/api/invoices', ['customerName' => 'Chidi', 'send' => true,
            'lines' => [['productId' => $shop->product->id, 'quantity' => 1, 'unitPrice' => 5000]]])->json();

        $s = $this->asUser($shop->owner)->getJson('/api/monitor/summary')->assertOk()->json();
        $this->assertSame([3, 25000, 20000, 20000, 5000, 1], [$s['sales'], $s['salesTotal'], $s['cashIn'], $s['cashInHand'], $s['owed'], $s['lowStock']]);
        $this->assertNotNull($invoice);
    }

    public function test_the_summary_notification_is_written_once_after_closing(): void
    {
        $shop = $this->shop();
        $count = fn () => Notification::withoutGlobalScope('business')->where('business_id', $shop->business->id)->where('type', 'SUMMARY')->count();

        Carbon::setTestNow(Carbon::parse('2026-12-10 12:00', Monitor::TZ));
        Monitor::dailySummaries();
        $this->assertSame(0, $count());

        Carbon::setTestNow(Carbon::parse('2026-12-10 20:30', Monitor::TZ));
        Monitor::dailySummaries();
        Monitor::dailySummaries();
        $this->assertSame(1, $count());

        Carbon::setTestNow(Carbon::parse('2026-12-11 20:30', Monitor::TZ));
        Monitor::dailySummaries();
        $this->assertSame(2, $count());
        Carbon::setTestNow();
    }

    public function test_no_summary_for_a_business_on_the_free_plan(): void
    {
        $shop = $this->shop();
        Subscription::where('business_id', $shop->business->id)->update(['plan' => 'FREE', 'status' => 'EXPIRED']);
        Carbon::setTestNow(Carbon::parse('2026-12-10 21:00', Monitor::TZ));
        Monitor::dailySummaries();
        $this->assertSame(0, Notification::withoutGlobalScope('business')->where('type', 'SUMMARY')->count());
        Carbon::setTestNow();
    }

    public function test_staff_report_adds_up_per_person(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->sale($shop, $manager);
        $this->sale($shop, $manager);
        $this->sale($shop);

        $rows = collect($this->asUser($shop->owner)->getJson('/api/monitor/staff')->assertOk()->json())->keyBy('userId');
        $this->assertSame([2, 20000], [$rows[$manager->id]['sales'], $rows[$manager->id]['salesTotal']]);
        $this->assertSame(1, $rows[$shop->owner->id]['sales']);
    }

    public function test_plans_decide_what_the_owner_can_read(): void
    {
        $shop = $this->shop();
        $this->sale($shop);
        Subscription::where('business_id', $shop->business->id)->update(['plan' => 'STARTER', 'status' => 'ACTIVE', 'current_period_end' => now()->addMonth()]);
        $this->asUser($shop->owner)->getJson('/api/monitor/feed')->assertOk();
        $this->asUser($shop->owner)->getJson('/api/monitor/staff')->assertStatus(402);
        $this->asUser($shop->owner)->putJson('/api/monitor/settings', ['opens' => '09:00'])->assertStatus(402);

        // Starter still records flagged things, but sends no alert.
        $this->sale($shop, null, ['discount' => 4000]);
        $this->assertSame([], $this->watching($shop));
        $this->assertTrue($this->feed($shop, '?watch=1')[0]['watch']);

        Subscription::where('business_id', $shop->business->id)->update(['plan' => 'FREE', 'status' => 'EXPIRED']);
        $this->asUser($shop->owner)->getJson('/api/monitor/feed')->assertStatus(402);
    }

    public function test_only_the_owner_can_look_and_each_business_sees_only_its_own(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');
        $manager = $this->member($a->business, 'MANAGER');
        $this->sale($a);
        $this->sale($b);

        $this->asUser($manager)->getJson('/api/monitor/feed')->assertForbidden();
        $this->asUser($a->staff)->getJson('/api/monitor/summary')->assertForbidden();
        $this->assertCount(1, $this->feed($a));
        $this->assertCount(1, $this->feed($b));
    }

    public function test_the_feed_pages_and_filters(): void
    {
        $shop = $this->shop(units: 200);
        for ($i = 0; $i < 45; $i++) {
            $this->sale($shop);
        }
        $first = $this->asUser($shop->owner)->getJson('/api/monitor/feed')->assertOk();
        $this->assertCount(40, $first['items']);
        $this->assertTrue($first['more']);
        $items = $first->json('items');
        $last = end($items);
        $next = $this->asUser($shop->owner)->getJson('/api/monitor/feed?before='.$last['id'])->json();
        $this->assertCount(5, $next['items']);
        $this->assertFalse($next['more']);
        $this->assertSame([], $this->feed($shop, '?type=VOID'));
        $this->asUser($shop->owner)->getJson('/api/monitor/feed?type=NOPE')->assertStatus(422);
    }

    public function test_settings_are_saved_and_checked(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->putJson('/api/monitor/settings', ['discountPercent' => 10, 'bigAmount' => 500000, 'afterHours' => false])->assertOk()
            ->assertJsonPath('discountPercent', 10)->assertJsonPath('afterHours', false);
        $this->asUser($shop->owner)->putJson('/api/monitor/settings', ['opens' => '25:00'])->assertStatus(422);
        $this->sale($shop, null, ['discount' => 1000]); // 10%
        $this->assertCount(1, $this->watching($shop));
    }

    public function test_old_entries_are_cleared(): void
    {
        $shop = $this->shop();
        $this->sale($shop);
        Activity::withoutGlobalScope('business')->update(['created_at' => now()->subDays(100)]);
        $this->assertSame(1, Monitor::prune());
        $this->assertSame(0, Activity::withoutGlobalScope('business')->count());
    }
}
