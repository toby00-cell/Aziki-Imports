<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Subscription;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\StockFixtures;
use Tests\TestCase;

class RestockTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    /** A shop with no products of its own: the fixture's default 'Rice' is archived so each test controls the list. */
    private function fresh(string $name = 'Ada'): object
    {
        $shop = $this->shop($name);
        DB::table('products')->where('id', $shop->product->id)->update(['archived_at' => now()]);

        return $shop;
    }

    private function upgrade(object $shop): void
    {
        Subscription::where('business_id', $shop->business->id)->update(['plan' => 'STARTER', 'interval' => 'MONTHLY', 'status' => 'ACTIVE',
            'current_period_end' => now()->addDays(20), 'trial_ends_at' => null]);
    }

    /** A product that has existed for 90 days, with stock now and a log of what left on given days ago. */
    private function stocked(object $shop, string $name, int $onHand, array $outs = [], ?int $cost = 1000, int $ageDays = 90): Product
    {
        $p = Product::create(['business_id' => $shop->business->id, 'name' => $name, 'unit' => 'bag', 'price' => 2000, 'cost_price' => $cost, 'category' => 'Food', 'low_stock_threshold' => 0]);
        DB::table('products')->where('id', $p->id)->update(['created_at' => now()->subDays($ageDays)]);
        if ($onHand > 0) {
            DB::table('inventory')->insert(['business_id' => $shop->business->id, 'warehouse_id' => $shop->warehouse->id, 'product_id' => $p->id, 'quantity' => $onHand]);
        }
        foreach ($outs as [$daysAgo, $qty]) {
            $this->move($shop, $p, 'OUT', $qty, $daysAgo);
        }

        return $p;
    }

    private function move(object $shop, Product $p, string $direction, int $qty, int $daysAgo, string $reason = 'Sale', array $extra = []): void
    {
        DB::table('stock_transactions')->insert($extra + ['id' => (string) Str::ulid(), 'business_id' => $shop->business->id, 'warehouse_id' => $shop->warehouse->id,
            'product_id' => $p->id, 'direction' => $direction, 'quantity' => $qty, 'reason' => $reason, 'source' => 'MANUAL',
            'created_at' => now()->subDays($daysAgo), 'updated_at' => now()->subDays($daysAgo)]);
    }

    private function advice(object $shop, string $query = ''): array
    {
        $this->upgrade($shop);

        return $this->asUser($shop->owner)->getJson('/api/restock'.$query)->assertOk()->json();
    }

    private function row(array $r, string $name): ?array
    {
        return collect($r['items'])->firstWhere('name', $name);
    }

    public function test_a_fast_seller_that_will_run_out_before_a_delivery_is_ordered_now(): void
    {
        $shop = $this->fresh();
        // 30 bags in 30 days = 1 a day; 5 left with a 7 day wait.
        $this->stocked($shop, 'Rice', 5, [[25, 10], [15, 10], [5, 10]]);

        $row = $this->row($this->advice($shop), 'Rice');

        $this->assertSame(['ORDER_NOW', 5], [$row['status'], $row['daysLeft']]);
        $this->assertEquals(7, $row['perWeek']);
        $this->assertSame(32, $row['suggested']);          // 1 a day x (7 + 30) days = 37, less 5 in hand
        $this->assertSame(32000, $row['orderCost']);
        $this->assertSame(5000, $row['tiedUp']);
    }

    public function test_out_of_stock_and_plenty_in_stock_and_the_order_of_the_list(): void
    {
        $shop = $this->fresh();
        $this->stocked($shop, 'Plenty', 200, [[20, 6], [10, 6], [2, 6]]);        // well over 120 days of stock
        $this->stocked($shop, 'Gone', 0, [[20, 10], [10, 10], [1, 10]]);
        $this->stocked($shop, 'Soon', 20, [[25, 10], [15, 10], [5, 10]]);        // 20 days left > 14 so fine
        $this->stocked($shop, 'Soonish', 11, [[25, 10], [15, 10], [5, 10]]);     // 11 days: within lead + 7

        $r = $this->advice($shop);

        $this->assertSame('OUT', $this->row($r, 'Gone')['status']);
        $this->assertSame('ORDER_SOON', $this->row($r, 'Soonish')['status']);
        $this->assertSame('OK', $this->row($r, 'Soon')['status']);
        $this->assertSame('TOO_MUCH', $this->row($r, 'Plenty')['status']);
        $this->assertSame(0, $this->row($r, 'Plenty')['suggested']);
        $this->assertSame(['Gone', 'Soonish', 'Plenty', 'Soon'], array_column($r['items'], 'name'));
        $this->assertSame([1, 2], [$r['summary']['urgentCount'], $r['summary']['toOrderCount']]);   // only Gone is urgent; Gone and Soonish need ordering
    }

    public function test_stock_that_does_not_sell_is_slow_and_its_money_is_counted(): void
    {
        $shop = $this->fresh();
        $this->stocked($shop, 'Dusty', 10, [], 5000);
        $this->stocked($shop, 'Nothing', 0, []);
        $this->stocked($shop, 'No cost', 4, [], null);

        $r = $this->advice($shop);

        $this->assertSame('SLOW', $this->row($r, 'Dusty')['status']);
        $this->assertNull($this->row($r, 'Nothing'));
        $this->assertSame(50000, $r['summary']['tiedUp']);
        $this->assertSame(50000, $r['summary']['stuckTiedUp']);
        $this->assertSame(2, $r['summary']['stuckCount']);
        $this->assertSame(1, $r['summary']['withoutCost']);
    }

    public function test_stock_counts_and_imports_are_not_sales(): void
    {
        $shop = $this->fresh();
        $p = $this->stocked($shop, 'Oil', 100, [[10, 30]]);
        $this->move($shop, $p, 'OUT', 500, 5, 'Reconciliation adjustment: recount');
        $this->move($shop, $p, 'IN', 400, 4, 'Shipment ABC');

        $row = $this->row($this->advice($shop), 'Oil');

        $this->assertSame(30, $row['sold']);
    }

    public function test_a_cancelled_sale_is_taken_off_only_when_the_sale_is_in_the_same_period(): void
    {
        $shop = $this->fresh();
        $p = $this->stocked($shop, 'Oil', 50, [[20, 30]]);
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        // 12 sold on invoice A 10 days ago and put back 9 days ago: net 0. Invoice B was 45 days ago, so its return is not ours to count.
        $this->move($shop, $p, 'OUT', 12, 10, 'Invoice A', ['invoice_id' => 'inv-a']);
        $this->move($shop, $p, 'IN', 12, 9, 'Invoice A voided', ['invoice_id' => 'inv-a']);
        $this->move($shop, $p, 'OUT', 8, 45, 'Invoice B', ['invoice_id' => 'inv-b']);
        $this->move($shop, $p, 'IN', 8, 5, 'Invoice B voided', ['invoice_id' => 'inv-b']);
        DB::statement('SET FOREIGN_KEY_CHECKS=1');

        $this->assertSame(30, $this->row($this->advice($shop), 'Oil')['sold']);
    }

    public function test_a_new_product_is_marked_as_a_rough_guess(): void
    {
        $shop = $this->fresh();
        $this->stocked($shop, 'Fresh', 3, [[2, 6]], 1000, 3);
        $this->stocked($shop, 'Steady', 3, [[25, 10], [15, 10], [5, 10]]);

        $r = $this->advice($shop);

        $this->assertTrue($this->row($r, 'Fresh')['lowConfidence']);
        $this->assertFalse($this->row($r, 'Steady')['lowConfidence']);
    }

    public function test_a_speeding_up_product_is_planned_at_the_faster_pace(): void
    {
        $shop = $this->fresh();
        // 2 bags a day for the last 14 days, almost nothing before that.
        $this->stocked($shop, 'Hot', 30, [[28, 2], [10, 14], [5, 14]]);

        $row = $this->row($this->advice($shop), 'Hot');

        $this->assertSame('UP', $row['trend']);
        $this->assertEquals(14, $row['perWeek']);   // 2 a day, not the 30-day average of 1
    }

    public function test_settings_change_the_advice_and_are_checked(): void
    {
        $shop = $this->fresh();
        $this->stocked($shop, 'Rice', 20, [[25, 10], [15, 10], [5, 10]]);

        $this->assertSame('OK', $this->row($this->advice($shop), 'Rice')['status']);
        $slow = $this->asUser($shop->owner)->getJson('/api/restock?lead=21&cover=14')->assertOk()->json();
        $this->assertSame('ORDER_NOW', $this->row($slow, 'Rice')['status']);
        $this->assertSame(15, $this->row($slow, 'Rice')['suggested']);   // 35 days x 1 - 20

        foreach (['lead=0', 'lead=100', 'cover=3', 'window=45'] as $bad) {
            $this->asUser($shop->owner)->getJson("/api/restock?{$bad}")->assertUnprocessable();
        }
    }

    public function test_access_plan_and_business_separation(): void
    {
        $a = $this->fresh('Ada');
        $b = $this->fresh('Bola');
        $this->stocked($a, 'Rice', 5, [[25, 10], [15, 10], [5, 10]]);
        Subscription::where('business_id', $a->business->id)->update(['status' => 'FREE', 'plan' => 'FREE', 'trial_ends_at' => null, 'current_period_end' => null]);

        $this->asUser($a->owner)->getJson('/api/restock')->assertStatus(402)->assertJson(['upgrade' => true]);

        $this->upgrade($a);
        $this->upgrade($b);
        $this->asUser($a->staff)->getJson('/api/restock')->assertForbidden();
        $this->asUser($a->owner)->getJson('/api/restock')->assertOk()->assertJsonPath('items.0.name', 'Rice');
        $this->assertSame([], collect($this->asUser($b->owner)->getJson('/api/restock')->json('items'))->where('name', 'Rice')->all());
    }
}
