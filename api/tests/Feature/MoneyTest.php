<?php

namespace Tests\Feature;

use App\Support\Finance;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\StockFixtures;
use Tests\TestCase;

class MoneyTest extends TestCase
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

    private function day(int $offset = 0): string
    {
        return Finance::today()->addDays($offset)->toDateString();
    }

    private function bill(object $shop, int $amount, int $dueIn, array $extra = []): string
    {
        return $this->asUser($shop->owner)->postJson('/api/bills', $extra + ['payee' => 'Supplier', 'kind' => 'SUPPLIER', 'amount' => $amount, 'dueOn' => $this->day($dueIn)])
            ->assertCreated()->json('id');
    }

    private function cash(object $shop, int $amount): void
    {
        $this->asUser($shop->owner)->putJson('/api/money/settings', ['cashOnHand' => $amount])->assertOk();
    }

    private function invoice(object $shop, int $total, int $paid, ?string $due, array $extra = []): string
    {
        $id = (string) Str::ulid();
        DB::table('invoices')->insert($extra + ['id' => $id, 'business_id' => $shop->business->id, 'token' => Str::random(30), 'status' => 'SENT', 'customer_name' => 'Customer',
            'subtotal' => $total, 'total' => $total, 'paid_total' => $paid, 'due_date' => $due, 'sent_at' => now(), 'created_at' => now(), 'updated_at' => now()]);

        return $id;
    }

    public function test_expenses_are_recorded_listed_by_month_changed_and_removed(): void
    {
        $shop = $this->shop();
        $ok = ['amount' => 250000, 'category' => 'TRANSPORT', 'spentOn' => $this->day(), 'payee' => 'Bolt', 'note' => 'Delivery run'];
        $id = $this->asUser($shop->owner)->postJson('/api/expenses', $ok)->assertCreated()->assertJsonPath('amount', 250000)->json('id');
        $this->asUser($shop->owner)->postJson('/api/expenses', ['amount' => 100000, 'category' => 'RENT', 'spentOn' => $this->day()])->assertCreated();

        $list = $this->asUser($shop->owner)->getJson('/api/expenses?month='.Finance::today()->format('Y-m'))->assertOk()->json();
        $this->assertSame([2, 350000], [count($list['items']), $list['total']]);

        $this->asUser($shop->owner)->putJson("/api/expenses/{$id}", ['amount' => 300000] + $ok)->assertOk()->assertJsonPath('amount', 300000);
        $this->asUser($shop->owner)->deleteJson("/api/expenses/{$id}")->assertOk();
        $this->assertSame(1, DB::table('expenses')->where('business_id', $shop->business->id)->count());

        foreach ([['amount' => 0], ['amount' => 1.5], ['category' => 'NOPE'], ['spentOn' => $this->day(3)], ['spentOn' => 'yesterday']] as $bad) {
            $this->asUser($shop->owner)->postJson('/api/expenses', $bad + $ok)->assertUnprocessable();
        }
    }

    public function test_only_the_owner_on_a_paid_plan_gets_in_and_each_business_stays_apart(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');
        $this->asUser($a->owner)->postJson('/api/expenses', ['amount' => 5000, 'category' => 'OTHER', 'spentOn' => $this->day()])->assertCreated();

        $this->asUser($b->owner)->getJson('/api/expenses')->assertOk()->assertJsonPath('total', 0);
        $this->asUser($a->staff)->getJson('/api/expenses')->assertForbidden();
        $manager = $this->member($a->business, 'MANAGER');
        $this->asUser($manager)->getJson('/api/expenses')->assertForbidden();
        $this->asUser($manager)->getJson('/api/money/forecast')->assertForbidden();

        $this->plan($a, 'FREE');
        $this->asUser($a->owner)->getJson('/api/expenses')->assertStatus(402)->assertJson(['upgrade' => true]);
    }

    public function test_paying_a_bill_records_the_expense_and_closes_or_reduces_it(): void
    {
        $shop = $this->shop();
        $one = $this->bill($shop, 1000000, 3);
        $part = $this->bill($shop, 1000000, 3, ['payee' => 'Dangote']);

        $r = $this->asUser($shop->owner)->postJson("/api/bills/{$one}/pay")->assertOk()->json();
        $this->assertSame([$this->day(), 1000000, 'STOCK', true], [$r['bill']['paidOn'], $r['expense']['amount'], $r['expense']['category'], $r['expense']['fromBill']]);
        $this->asUser($shop->owner)->postJson("/api/bills/{$one}/pay")->assertNotFound();

        $this->asUser($shop->owner)->postJson("/api/bills/{$part}/pay", ['amount' => 1000001])->assertUnprocessable();
        $this->asUser($shop->owner)->postJson("/api/bills/{$part}/pay", ['amount' => 400000])->assertOk()->assertJsonPath('bill.amount', 600000)->assertJsonPath('bill.paidOn', null);

        $list = $this->asUser($shop->owner)->getJson('/api/bills')->assertOk()->json();
        $this->assertSame([1, 600000, 1], [count($list['open']), $list['totalOpen'], count($list['paid'])]);

        $expense = DB::table('expenses')->where('bill_id', $part)->value('id');
        $this->asUser($shop->owner)->putJson("/api/expenses/{$expense}", ['amount' => 1, 'category' => 'OTHER', 'spentOn' => $this->day()])->assertUnprocessable();
    }

    public function test_a_double_tap_or_a_removed_bill_payment_does_not_slip_through(): void
    {
        $shop = $this->shop();
        $id = $this->asUser($shop->owner)->postJson('/api/bills', ['payee' => 'Landlord', 'kind' => 'RENT', 'amount' => 500000, 'dueOn' => $this->day(2), 'repeat' => 'WEEKLY'])->json('id');

        $this->asUser($shop->owner)->postJson("/api/bills/{$id}/pay", ['dueOn' => $this->day(2)])->assertOk();
        $this->asUser($shop->owner)->postJson("/api/bills/{$id}/pay", ['dueOn' => $this->day(2)])->assertUnprocessable();
        $this->assertSame(1, DB::table('expenses')->where('bill_id', $id)->count());

        $expense = DB::table('expenses')->where('bill_id', $id)->value('id');
        $this->asUser($shop->owner)->deleteJson("/api/expenses/{$expense}")->assertUnprocessable();
        $this->asUser($shop->owner)->postJson('/api/bills', ['payee' => 'X', 'kind' => 'OTHER', 'amount' => 100, 'dueOn' => '0500-01-01', 'repeat' => 'WEEKLY'])->assertUnprocessable();
    }

    public function test_a_repeating_bill_moves_to_its_next_date_and_keeps_its_day_of_the_month(): void
    {
        $shop = $this->shop();
        $id = $this->asUser($shop->owner)->postJson('/api/bills', ['payee' => 'Landlord', 'kind' => 'RENT', 'amount' => 500000, 'dueOn' => '2027-01-31', 'repeat' => 'MONTHLY'])
            ->assertCreated()->json('id');

        $this->asUser($shop->owner)->postJson("/api/bills/{$id}/pay", ['amount' => 100])->assertUnprocessable();
        $this->asUser($shop->owner)->postJson("/api/bills/{$id}/pay")->assertOk()->assertJsonPath('bill.dueOn', '2027-02-28')->assertJsonPath('bill.paidOn', null)->assertJsonPath('expense.category', 'RENT');
        $this->asUser($shop->owner)->postJson("/api/bills/{$id}/pay")->assertOk()->assertJsonPath('bill.dueOn', '2027-03-31');
        $this->assertSame(2, DB::table('expenses')->where('bill_id', $id)->count());
    }

    public function test_cash_is_saved_with_its_date_and_checked(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->getJson('/api/money/settings')->assertOk()->assertJson(['cashOnHand' => null]);
        $this->asUser($shop->owner)->putJson('/api/money/settings', ['cashOnHand' => 2500000, 'minCash' => 100000])->assertOk()
            ->assertJson(['cashOnHand' => 2500000, 'asOf' => $this->day(), 'minCash' => 100000, 'stale' => false]);
        $this->asUser($shop->owner)->putJson('/api/money/settings', ['cashOnHand' => -1])->assertUnprocessable();
    }

    public function test_the_forecast_needs_cash_and_the_business_plan(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->getJson('/api/money/forecast')->assertOk()->assertJson(['ready' => false, 'reason' => 'CASH']);

        $this->plan($shop, 'STARTER');
        $this->asUser($shop->owner)->getJson('/api/money/forecast')->assertStatus(402)->assertJson(['upgrade' => true]);
        $this->asUser($shop->owner)->getJson('/api/expenses')->assertOk();
    }

    public function test_a_big_bill_that_cash_cannot_cover_is_a_shortage_on_its_due_date(): void
    {
        $shop = $this->shop();
        $this->cash($shop, 5000000);
        $this->bill($shop, 6000000, 10);

        $f = $this->asUser($shop->owner)->getJson('/api/money/forecast')->assertOk()->json();

        $this->assertSame(['SHORT', $this->day(10), 10], [$f['level'], $f['on'], $f['inDays']]);
        $this->assertSame(56, count($f['days']));
        $this->assertSame(-1000000, $f['days'][9]['expected']);
        $this->assertSame(5000000, $f['days'][8]['expected']);
        $this->assertEqualsCanonicalizing(['NO_SPENDING', 'NO_SALES'], $f['notes']);
        $this->assertSame([6000000, 0], [$f['youOwe'], $f['youOweOverdue']]);
    }

    public function test_slow_paying_customers_turn_a_fine_forecast_into_a_tight_one(): void
    {
        $shop = $this->shop();
        $this->cash($shop, 5000000);
        $this->invoice($shop, 3000000, 0, $this->day(3));      // due in 3 days: expected 5 days later, 90% (cautious 70%)
        $this->bill($shop, 7500000, 10);

        $f = $this->asUser($shop->owner)->getJson('/api/money/forecast')->assertOk()->json();

        $this->assertSame(['TIGHT', $this->day(10)], [$f['level'], $f['on']]);
        $this->assertSame(200000, $f['days'][9]['expected']);
        $this->assertSame(-400000, $f['days'][9]['cautious']);
        $this->assertSame([3000000, 0], [$f['owedToYou'], $f['owedOverdue']]);
    }

    public function test_old_unpaid_invoices_count_for_little_and_late_bills_are_assumed_paid_tomorrow(): void
    {
        $shop = $this->shop();
        $this->cash($shop, 1000000);
        $this->invoice($shop, 1000000, 0, $this->day(-40));
        $this->bill($shop, 200000, -2);
        $this->bill($shop, 100000, 5, ['repeat' => 'MONTHLY', 'payee' => 'Landlord', 'kind' => 'RENT']);

        $f = $this->asUser($shop->owner)->getJson('/api/money/forecast')->assertOk()->json();

        $this->assertSame(250000, $f['next30']['invoicesIn']);                 // 25% of it, a month from now
        $this->assertSame(300000, $f['next30']['billsOut']);                   // late bill tomorrow + the first rent
        $this->assertSame([1000000, 1000000], [$f['owedToYou'], $f['owedOverdue']]);
        $this->assertSame([300000, 200000], [$f['youOwe'], $f['youOweOverdue']]);
        $this->assertSame(800000, $f['days'][0]['expected']);                  // 1,000,000 less the late bill paid tomorrow
    }

    public function test_everyday_sales_and_spending_set_the_pace(): void
    {
        $shop = $this->shop();
        $this->cash($shop, 1000000);
        $inv = $this->invoice($shop, 280000, 280000, null);
        DB::table('invoice_payments')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'invoice_id' => $inv, 'amount' => 280000, 'method' => 'CASH',
            'status' => 'PAID', 'paid_on' => $this->day(), 'created_at' => now(), 'updated_at' => now()]);
        $this->asUser($shop->owner)->postJson('/api/expenses', ['amount' => 70000, 'category' => 'POWER', 'spentOn' => $this->day()])->assertCreated();

        $f = $this->asUser($shop->owner)->getJson('/api/money/forecast')->assertOk()->json();

        $this->assertSame([40000, 10000], [$f['basis']['salesPerDay'], $f['basis']['spendPerDay']]);   // over 7 days
        $this->assertSame(1030000, $f['days'][0]['expected']);
        $this->assertSame(1000000 + 30000 * 56, $f['days'][55]['expected']);
        $this->assertSame('OK', $f['level']);
        $this->assertSame([], $f['notes']);
    }

    public function test_the_month_shows_sales_cost_spending_and_profit(): void
    {
        $shop = $this->shop();
        $inv = $this->invoice($shop, 1100000, 400000, null, ['vat_amount' => 100000]);
        DB::table('invoice_items')->insert(['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'invoice_id' => $inv, 'product_id' => $shop->product->id,
            'description' => 'Rice', 'quantity' => 3, 'unit_price' => 366666, 'total' => 1100000, 'created_at' => now(), 'updated_at' => now()]);
        foreach ([['RENT', 200000], ['STOCK', 500000]] as [$category, $amount]) {
            $this->asUser($shop->owner)->postJson('/api/expenses', ['amount' => $amount, 'category' => $category, 'spentOn' => $this->day()])->assertCreated();
        }
        $this->bill($shop, 90000, 4);

        $s = $this->asUser($shop->owner)->getJson('/api/money/summary?month='.now(Finance::TZ)->format('Y-m'))->assertOk()->json();

        $this->assertSame([1000000, 12000, 700000], [$s['sales'], $s['costOfGoods'], $s['expenses']]);    // 3 bags at 4,000 cost
        $this->assertSame(1000000 - 12000 - 200000, $s['profit']);       // stock bought is not taken off twice
        $this->assertSame([700000, 90000], [$s['owedToYou'], $s['youOwe']]);
        $this->asUser($shop->owner)->getJson('/api/money/summary?month=nonsense')->assertUnprocessable();
    }

    public function test_the_owner_is_warned_once_a_week_when_cash_will_run_short(): void
    {
        $shop = $this->shop();
        $this->travelTo(now(Finance::TZ)->setTime(10, 0));
        $this->cash($shop, 100000);
        $this->bill($shop, 5000000, 5);

        Finance::cashWarnings();
        Finance::cashWarnings();

        $this->assertSame(1, DB::table('notifications')->where('type', 'CASH')->where('target_user_id', $shop->owner->id)->count());
        $this->travel(8)->days();
        Finance::cashWarnings();
        $this->assertSame(2, DB::table('notifications')->where('type', 'CASH')->count());
    }

    public function test_no_warning_on_the_free_plan_or_when_the_forecast_is_fine(): void
    {
        $free = $this->shop('Ada');
        $fine = $this->shop('Bola');
        $this->travelTo(now(Finance::TZ)->setTime(10, 0));
        foreach ([$free, $fine] as $shop) {
            $this->cash($shop, 100000);
        }
        $this->bill($free, 5000000, 5);
        $this->plan($free, 'FREE');

        Finance::cashWarnings();

        $this->assertSame(0, DB::table('notifications')->where('type', 'CASH')->count());
    }
}
