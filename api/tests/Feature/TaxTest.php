<?php

namespace Tests\Feature;

use App\Support\Tax;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\StockFixtures;
use Tests\TestCase;

class TaxTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    private function plan(object $shop, string $plan): void
    {
        DB::table('subscriptions')->where('business_id', $shop->business->id)->update($plan === 'FREE'
            ? ['plan' => 'FREE', 'status' => 'FREE', 'trial_ends_at' => null, 'current_period_end' => null]
            : ['plan' => $plan, 'interval' => 'MONTHLY', 'status' => 'ACTIVE', 'current_period_end' => now()->addYears(5), 'trial_ends_at' => null]);
    }

    private function at(string $when): void
    {
        $this->travelTo(Carbon::parse($when, 'Africa/Lagos'));
    }

    private function profile(object $shop, array $over = []): array
    {
        return $this->asUser($shop->owner)->putJson('/api/tax/profile', $over + ['structure' => 'SOLE', 'vatRegistered' => true, 'paysStaff' => false, 'withholds' => false])->assertOk()->json();
    }

    private function dates(array $report): array
    {
        return collect($report['deadlines'])->keyBy('key')->all();
    }

    private function taxNotes(?string $userId = null): int
    {
        return DB::table('notifications')->where('type', 'TAX')->when($userId, fn ($q) => $q->where('target_user_id', $userId))->count();
    }

    public function test_the_checklist_notices_what_is_already_recorded(): void
    {
        $shop = $this->shop();
        $r = $this->asUser($shop->owner)->getJson('/api/tax')->assertOk()->json();
        $this->assertNull($r['profile']);
        $this->assertSame([], $r['deadlines']);
        $items = collect($r['checklist'])->keyBy('key');
        $this->assertSame([false, false, false], [$items['tin']['done'], $items['sales']['done'], $items['spending']['done']]);

        DB::table('invoice_settings')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'tax_id' => '1234567-0001', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('expenses')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'spent_on' => Tax::today()->toDateString(), 'amount' => 1000, 'category' => 'RENT', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('invoices')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'token' => Str::random(30), 'status' => 'SENT', 'number' => 'INV-1', 'customer_name' => 'Walk-in', 'subtotal' => 1000000, 'vat_amount' => 75000,
            'total' => 1075000, 'paid_total' => 0, 'due_date' => Tax::today()->toDateString(), 'sent_at' => now(), 'created_at' => now(), 'updated_at' => now()]);

        $r = $this->asUser($shop->owner)->getJson('/api/tax')->json();
        $items = collect($r['checklist'])->keyBy('key');
        $this->assertSame([true, true, true], [$items['tin']['done'], $items['sales']['done'], $items['spending']['done']]);
        $this->assertSame(1000000, $r['turnover']['last12Months']);          // VAT is not part of sales
        $this->assertTrue($r['turnover']['withinSmallBusinessLimit']);
        $this->assertSame(0, $r['turnover']['percentOfLimit']);
    }

    public function test_dates_follow_the_answers_and_weekends_move_to_the_working_day_before(): void
    {
        $shop = $this->shop();
        $this->plan($shop, 'STARTER');                      // so the plan outlasts the dates we travel to
        $this->at('2026-12-17 10:00');
        $d = $this->dates($this->profile($shop, ['paysStaff' => true]));

        $this->assertSame(['2026-12-21', 4, false], [$d['vat:2026-11']['date'], $d['vat:2026-11']['daysLeft'], $d['vat:2026-11']['filed']]);
        $this->assertSame(['2026-12-10', -7], [$d['paye:2026-11']['date'], $d['paye:2026-11']['daysLeft']]);
        $this->assertSame(['2027-01-31', '2027-01-29', true], [$d['payeReturn:2026']['date'], $d['payeReturn:2026']['planBy'], $d['payeReturn:2026']['weekend']]);
        $this->assertArrayNotHasKey('wht:2026-11', $d);
        $this->assertArrayNotHasKey('company:2026-12', $d);

        $d = $this->dates($this->profile($shop, ['vatRegistered' => false, 'withholds' => true]));
        $this->assertArrayNotHasKey('vat:2026-11', $d);
        $this->assertSame('2026-12-21', $d['wht:2026-11']['date']);

        $this->at('2027-02-10 10:00');
        $d = $this->dates($this->profile($shop, ['vatRegistered' => true]));
        $this->assertSame(['2027-02-21', '2027-02-19'], [$d['vat:2027-01']['date'], $d['vat:2027-01']['planBy']]);   // 21 Feb 2027 is a Sunday
    }

    public function test_a_company_return_is_due_six_months_after_the_year_end(): void
    {
        $shop = $this->shop();
        $this->plan($shop, 'STARTER');                      // so the plan outlasts the dates we travel to
        $this->at('2027-06-20 10:00');
        $d = $this->dates($this->profile($shop, ['structure' => 'COMPANY', 'vatRegistered' => false]));
        $this->assertSame('2027-06-30', $d['company:2026-12']['date']);
        $this->assertArrayNotHasKey('personal:2026', $d);

        $this->at('2026-12-17 10:00');
        $d = $this->dates($this->profile($shop, ['structure' => 'COMPANY', 'vatRegistered' => false, 'yearEndMonth' => 6]));
        $this->assertSame('2026-12-31', $d['company:2026-06']['date']);

        $this->at('2027-03-20 10:00');
        $d = $this->dates($this->profile($shop, ['structure' => 'SOLE', 'vatRegistered' => false]));
        $this->assertSame('2027-03-31', $d['personal:2026']['date']);
        $this->assertArrayNotHasKey('company:2026-06', $d);
    }

    public function test_ticking_things_off(): void
    {
        $shop = $this->shop();
        $this->plan($shop, 'STARTER');                      // so the plan outlasts the dates we travel to
        $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => 'registered', 'done' => true])->assertUnprocessable();   // answer the questions first
        $this->at('2026-12-17 10:00');
        $this->profile($shop, ['paysStaff' => true]);

        $r = $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => 'registered', 'done' => true])->assertOk()->json();
        $this->assertSame([true, '2026-12-17'], [collect($r['checklist'])->firstWhere('key', 'registered')['done'], collect($r['checklist'])->firstWhere('key', 'registered')['doneOn']]);
        $r = $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => 'vat:2026-11', 'done' => true])->assertOk()->json();
        $this->assertTrue($this->dates($r)['vat:2026-11']['filed']);
        $r = $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => 'staff', 'done' => true])->assertOk()->json();
        $r = $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => 'vat:2026-11', 'done' => false])->json();
        $this->assertFalse($this->dates($r)['vat:2026-11']['filed']);

        foreach (['tin', 'sales', 'vat:1999-01', 'made-up', 'wht:2026-11'] as $bad) {
            $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => $bad, 'done' => true])->assertUnprocessable();
        }

        // Changing the answers drops ticks that no longer apply.
        $this->asUser($shop->owner)->postJson('/api/tax/check', ['key' => 'vat:2026-11', 'done' => true])->assertOk();
        $this->profile($shop, ['paysStaff' => false, 'vatRegistered' => false]);
        $this->assertSame(['registered' => '2026-12-17'], json_decode(DB::table('tax_profiles')->value('checks'), true));
    }

    public function test_answers_are_checked(): void
    {
        $shop = $this->shop();
        foreach ([['structure' => 'OTHER'], ['vatRegistered' => 'maybe'], ['yearEndMonth' => 13], ['structure' => null]] as $bad) {
            $this->asUser($shop->owner)->putJson('/api/tax/profile', $bad + ['structure' => 'SOLE', 'vatRegistered' => true, 'paysStaff' => false, 'withholds' => false])->assertUnprocessable();
        }
        $this->asUser($shop->owner)->putJson('/api/tax/profile', ['structure' => 'SOLE'])->assertUnprocessable();
    }

    public function test_reminders_come_once_five_days_before_and_once_if_missed(): void
    {
        $shop = $this->shop();
        $this->plan($shop, 'STARTER');                      // so the plan outlasts the dates we travel to
        $this->at('2026-12-14 09:00');                      // seven days before the 21st: too early
        $this->profile($shop);
        Tax::reminders();
        $this->assertSame(0, $this->taxNotes());

        $this->at('2026-12-17 06:00');                      // before 7 in the morning
        Tax::reminders();
        $this->assertSame(0, $this->taxNotes());

        $this->at('2026-12-17 08:00');
        Tax::reminders();
        Tax::reminders();
        $this->assertSame(1, $this->taxNotes($shop->owner->id));
        $this->assertSame(0, $this->taxNotes($shop->staff->id));
        $this->assertStringContainsString('VAT return for November 2026', DB::table('notifications')->where('type', 'TAX')->value('message'));

        $this->at('2026-12-23 08:00');                      // two days late
        Tax::reminders();
        Tax::reminders();
        $this->assertSame(2, $this->taxNotes());
        $this->assertStringContainsString('Missed?', DB::table('notifications')->where('type', 'TAX')->orderByDesc('id')->value('message'));

        $this->at('2026-12-31 08:00');                      // too long ago to nag about
        Tax::reminders();
        $this->assertSame(2, $this->taxNotes());
    }

    public function test_nothing_is_sent_for_filed_dates_or_without_the_plan(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');
        $this->plan($a, 'STARTER');
        $this->plan($b, 'STARTER');
        $this->at('2026-12-17 08:00');
        $this->profile($a);
        $this->profile($b);
        $this->asUser($a->owner)->postJson('/api/tax/check', ['key' => 'vat:2026-11', 'done' => true])->assertOk();
        $this->plan($b, 'FREE');

        Tax::reminders();
        $this->assertSame(0, $this->taxNotes());
        $this->plan($b, 'STARTER');
        Tax::reminders();
        $this->assertSame([1, 0], [$this->taxNotes($b->owner->id), $this->taxNotes($a->owner->id)]);
    }

    public function test_only_the_owner_on_a_paid_plan_and_each_business_apart(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');
        $this->profile($a, ['paysStaff' => true]);

        $this->assertNull($this->asUser($b->owner)->getJson('/api/tax')->assertOk()->json('profile'));
        $this->asUser($a->staff)->getJson('/api/tax')->assertForbidden();
        $this->asUser($this->member($a->business, 'MANAGER'))->putJson('/api/tax/profile', ['structure' => 'SOLE', 'vatRegistered' => true, 'paysStaff' => false, 'withholds' => false])->assertForbidden();

        $this->plan($a, 'FREE');
        $this->asUser($a->owner)->getJson('/api/tax')->assertStatus(402)->assertJson(['upgrade' => true]);
    }
}
