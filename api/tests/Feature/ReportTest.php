<?php

namespace Tests\Feature;

use App\Support\Finance;
use App\Support\Report;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\StockFixtures;
use Tests\TestCase;

class ReportTest extends TestCase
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
            : ['plan' => $plan, 'interval' => 'MONTHLY', 'status' => 'ACTIVE', 'current_period_end' => now()->addDays(20), 'trial_ends_at' => null]);
    }

    private function invoice(object $shop, int $total, int $vat, int $paid, string $name = 'Customer'): void
    {
        DB::table('invoices')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'token' => Str::random(30), 'status' => 'SENT', 'number' => 'INV-'.Str::random(5),
            'customer_name' => $name, 'subtotal' => $total - $vat, 'vat_amount' => $vat, 'total' => $total, 'paid_total' => $paid, 'due_date' => Finance::today()->toDateString(),
            'sent_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
    }

    private function expense(object $shop, int $amount, string $category, string $payee = 'Someone'): void
    {
        DB::table('expenses')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'spent_on' => Finance::today()->toDateString(), 'amount' => $amount,
            'category' => $category, 'payee' => $payee, 'created_at' => now(), 'updated_at' => now()]);
    }

    private function token(string $url): string
    {
        return basename(parse_url($url, PHP_URL_PATH));
    }

    public function test_the_report_adds_up_for_the_month(): void
    {
        $shop = $this->shop();
        $this->invoice($shop, 1075000, 75000, 1075000, 'Chidi Stores');
        $this->invoice($shop, 500000, 0, 100000);
        $this->expense($shop, 200000, 'RENT');
        $this->expense($shop, 300000, 'STOCK');
        DB::table('invoice_payments')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'invoice_id' => DB::table('invoices')->where('business_id', $shop->business->id)->value('id'),
            'amount' => 1075000, 'method' => 'TRANSFER', 'status' => 'PAID', 'paid_on' => Finance::today()->toDateString(), 'created_at' => now(), 'updated_at' => now()]);

        $r = $this->asUser($shop->owner)->getJson('/api/report?month='.now(Finance::TZ)->format('Y-m'))->assertOk()->json();

        $this->assertSame([1500000, 75000, 2, 500000], [$r['summary']['sales'], $r['summary']['vatCollected'], $r['summary']['invoiceCount'], $r['summary']['expenses']]);
        $this->assertSame(1500000 - 0 - 200000, $r['summary']['profit']);       // stock bought is not taken off twice
        $this->assertSame([['method' => 'TRANSFER', 'total' => 1075000, 'count' => 1]], $r['received']);
        $this->assertCount(2, $r['invoices']);
        $this->assertSame(400000, collect($r['owed'])->sum('balance'));
        $this->assertCount(2, $r['expenses']);
    }

    public function test_other_months_are_empty_and_bad_months_are_refused(): void
    {
        $shop = $this->shop();
        $this->invoice($shop, 100000, 0, 0);

        $r = $this->asUser($shop->owner)->getJson('/api/report?month='.now(Finance::TZ)->subMonths(2)->format('Y-m'))->assertOk()->json();
        $this->assertSame([0, 0], [$r['summary']['sales'], count($r['invoices'])]);
        foreach (['nonsense', '2026-13', now(Finance::TZ)->addMonth()->format('Y-m'), '1999-01'] as $bad) {
            $this->asUser($shop->owner)->getJson('/api/report?month='.$bad)->assertUnprocessable();
        }
    }

    public function test_the_spreadsheet_is_safe_to_open_and_keeps_negative_numbers(): void
    {
        $shop = $this->shop();
        $this->invoice($shop, 100000, 0, 0, '=HYPERLINK("http://x")');
        $this->expense($shop, 900000, 'RENT', '@cmd');

        $res = $this->asUser($shop->owner)->get('/api/report/csv?month='.now(Finance::TZ)->format('Y-m'))->assertOk();
        $csv = $res->getContent();

        $this->assertStringContainsString('text/csv', $res->headers->get('Content-Type'));
        $this->assertStringContainsString('"\'=HYPERLINK(""http://x"")"', $csv);
        $this->assertStringContainsString('"\'@cmd"', $csv);
        $this->assertStringContainsString('"Estimated profit",-8000.00', $csv);
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
    }

    public function test_an_accountant_link_works_without_signing_in_until_it_is_removed_or_expires(): void
    {
        $shop = $this->shop();
        $this->invoice($shop, 100000, 0, 0, 'Chidi Stores');
        $made = $this->asUser($shop->owner)->postJson('/api/accountant-links', ['label' => 'Mr Bello', 'days' => 30])->assertCreated()->json();
        $token = $this->token($made['url']);

        $this->app['auth']->forgetGuards();
        $this->flushHeaders();
        $page = $this->get("/a/{$token}")->assertOk()->assertSee('Chidi Stores')->assertSee('Download spreadsheet');
        $this->assertStringContainsString("script-src 'sha256-", $page->headers->get('Content-Security-Policy'));
        $this->assertStringContainsString('no-store', $page->headers->get('Cache-Control'));
        $this->get("/a/{$token}/csv")->assertOk();
        $this->assertSame(2, (int) DB::table('accountant_links')->value('views'));

        // Only a fingerprint is kept, never the link itself.
        $this->assertNull(DB::table('accountant_links')->where('token_hash', $token)->first());
        $this->assertNotNull(DB::table('accountant_links')->where('token_hash', \App\Models\AccountantLink::hash($token))->first());
        $this->get('/a/'.Str::random(40))->assertNotFound();
        $this->get('/a/short')->assertNotFound();
        $this->get("/a/{$token}?month=2999-01")->assertNotFound();

        $list = $this->asUser($shop->owner)->getJson('/api/accountant-links')->assertOk()->json('items');
        $this->assertSame([1, 'Mr Bello', true], [count($list), $list[0]['label'], $list[0]['active']]);
        $this->assertArrayNotHasKey('url', $list[0]);

        $this->asUser($shop->owner)->deleteJson('/api/accountant-links/'.$made['id'])->assertOk()->assertJsonPath('active', false);
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();
        $this->get("/a/{$token}")->assertNotFound();
        $this->get("/a/{$token}/csv")->assertNotFound();
    }

    public function test_a_link_stops_at_its_end_date_and_when_the_plan_no_longer_has_reports(): void
    {
        $shop = $this->shop();
        $token = $this->token($this->asUser($shop->owner)->postJson('/api/accountant-links', ['label' => 'A', 'days' => 1])->json('url'));
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();
        $this->get("/a/{$token}")->assertOk();

        $this->plan($shop, 'FREE');
        $this->get("/a/{$token}")->assertNotFound();

        $this->plan($shop, 'STARTER');
        $this->get("/a/{$token}")->assertOk();
        $this->travel(2)->days();
        $this->plan($shop, 'STARTER');
        $this->get("/a/{$token}")->assertNotFound();
    }

    public function test_printing_makes_a_short_link_that_is_not_listed(): void
    {
        $shop = $this->shop();
        $url = $this->asUser($shop->owner)->postJson('/api/report/open', ['month' => now(Finance::TZ)->format('Y-m')])->assertOk()->json('url');
        $token = $this->token($url);

        $this->asUser($shop->owner)->getJson('/api/accountant-links')->assertOk()->assertJsonCount(0, 'items');
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();
        $this->get($url)->assertOk()->assertSee('Print or save as PDF')->assertDontSee('Download spreadsheet');
        $this->travel(16)->minutes();
        $this->get("/a/{$token}")->assertNotFound();
    }

    public function test_only_the_owner_on_a_paid_plan_and_only_their_own_links(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');
        $made = $this->asUser($a->owner)->postJson('/api/accountant-links', ['label' => 'Mine'])->assertCreated()->json();

        $this->asUser($b->owner)->getJson('/api/accountant-links')->assertOk()->assertJsonCount(0, 'items');
        $this->asUser($b->owner)->deleteJson('/api/accountant-links/'.$made['id'])->assertNotFound();
        $this->asUser($a->staff)->getJson('/api/report')->assertForbidden();
        $manager = $this->member($a->business, 'MANAGER');
        $this->asUser($manager)->postJson('/api/accountant-links', ['label' => 'X'])->assertForbidden();
        $this->asUser($a->owner)->postJson('/api/accountant-links', ['label' => '_print'])->assertUnprocessable();
        $this->asUser($a->owner)->postJson('/api/accountant-links', ['label' => 'Z', 'days' => 0])->assertUnprocessable();

        $this->plan($a, 'FREE');
        $this->asUser($a->owner)->getJson('/api/report')->assertStatus(402)->assertJson(['upgrade' => true]);
    }

    public function test_at_most_ten_active_links(): void
    {
        $shop = $this->shop();
        foreach (range(1, 10) as $i) {
            $this->asUser($shop->owner)->postJson('/api/accountant-links', ['label' => "L{$i}"])->assertCreated();
        }
        $this->asUser($shop->owner)->postJson('/api/accountant-links', ['label' => 'Eleventh'])->assertUnprocessable();
    }

    public function test_month_validation(): void
    {
        $this->assertTrue(Report::validMonth(now(Finance::TZ)->format('Y-m')));
        $this->assertFalse(Report::validMonth(null));
        $this->assertFalse(Report::validMonth('2026-1'));
    }
}
