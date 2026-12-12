<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\StockFixtures;
use Tests\TestCase;

class PresetsTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    public function test_the_owner_picks_a_business_type_and_everyone_can_read_its_suggestions(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->getJson('/api/business-type')->assertOk()->assertJson(['type' => null, 'preset' => null])->assertJsonCount(7, 'options');

        $this->asUser($shop->owner)->putJson('/api/business-type', ['type' => 'PHARMACY'])->assertOk()
            ->assertJsonPath('type', 'PHARMACY')->assertJsonPath('preset.expiry', true)->assertJsonPath('preset.units.0', 'pack');
        $this->asUser($shop->staff)->getJson('/api/business-type')->assertOk()->assertJsonPath('type', 'PHARMACY');

        $this->asUser($shop->owner)->putJson('/api/business-type', ['type' => 'NONSENSE'])->assertUnprocessable();
        $this->asUser($shop->staff)->putJson('/api/business-type', ['type' => 'FASHION'])->assertForbidden();
        $this->assertSame('PHARMACY', Business::whereKey($shop->business->id)->value('business_type'));
    }

    public function test_a_type_can_be_chosen_when_signing_up_and_a_bad_one_is_refused(): void
    {
        Mail::fake();
        $body = ['name' => 'Bola', 'businessName' => 'Bola Chemist', 'email' => 'bola@example.com', 'password' => 'long-test-password', 'deviceId' => 'd1'];
        $this->postJson('/api/auth/register', $body + ['businessType' => 'PHARMACY'])->assertCreated();
        $this->assertSame('PHARMACY', Business::where('name', 'Bola Chemist')->value('business_type'));

        $this->postJson('/api/auth/register', ['email' => 'c@example.com', 'businessName' => 'C'] + $body + ['businessType' => 'X'])->assertUnprocessable();
        $this->postJson('/api/auth/register', ['email' => 'd@example.com', 'businessName' => 'D Stores'] + $body)->assertCreated();
        $this->assertNull(Business::where('name', 'D Stores')->value('business_type'));
    }

    public function test_wholesale_price_and_expiry_are_saved_and_checked(): void
    {
        $shop = $this->shop();
        $r = $this->asUser($shop->owner)->postJson('/api/products', ['name' => 'Paracetamol', 'category' => 'Pain relief', 'price' => 50000,
            'costPrice' => 30000, 'wholesalePrice' => 40000, 'expiresOn' => '2027-06-30'])->assertCreated()
            ->assertJsonPath('wholesalePrice', 40000)->assertJsonPath('expiresOn', '2027-06-30');

        $id = $r->json('id');
        $this->asUser($shop->owner)->putJson("/api/products/{$id}", ['name' => 'Paracetamol', 'category' => 'Pain relief', 'price' => 50000, 'expiresOn' => null])
            ->assertOk()->assertJsonPath('expiresOn', null)->assertJsonPath('wholesalePrice', 40000);
        $this->asUser($shop->owner)->putJson("/api/products/{$id}", ['name' => 'Paracetamol', 'category' => 'Pain relief', 'price' => 50000, 'expiresOn' => 'soon'])->assertUnprocessable();
    }

    public function test_expiring_lists_stocked_products_soonest_first_and_skips_the_rest(): void
    {
        $shop = $this->shop('Ada', 10);
        $make = function (string $name, ?string $date, int $units) use ($shop): void {
            $product = Product::create(['business_id' => $shop->business->id, 'name' => $name, 'unit' => 'pack', 'price' => 1000, 'category' => 'Drugs',
                'low_stock_threshold' => 0, 'expires_on' => $date]);
            if ($units > 0) {
                DB::table('inventory')->insert(['business_id' => $shop->business->id, 'warehouse_id' => $shop->warehouse->id, 'product_id' => $product->id, 'quantity' => $units]);
            }
        };
        $today = now('Africa/Lagos');
        $make('Soon', $today->copy()->addDays(10)->toDateString(), 5);
        $make('Expired', $today->copy()->subDays(3)->toDateString(), 2);
        $make('Today', $today->toDateString(), 1);
        $make('Far', $today->copy()->addDays(200)->toDateString(), 5);
        $make('Sold out', $today->copy()->addDays(5)->toDateString(), 0);
        $make('No date', null, 5);

        $rows = $this->asUser($shop->owner)->getJson('/api/products/expiring')->assertOk()->json();
        $this->assertSame(['Expired', 'Today', 'Soon'], array_column($rows, 'name'));
        $this->assertSame([-3, 0, 10], array_column($rows, 'daysLeft'));
        $this->assertSame(5, $rows[2]['quantity']);
        $this->asUser($shop->owner)->getJson('/api/products/expiring?days=300')->assertJsonCount(4);
        $this->asUser($shop->owner)->getJson('/api/products/expiring?days=0')->assertUnprocessable();
    }

    public function test_expiry_never_leaks_across_businesses(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');
        DB::table('products')->where('id', $a->product->id)->update(['expires_on' => now('Africa/Lagos')->addDays(2)->toDateString()]);

        $this->asUser($a->owner)->getJson('/api/products/expiring')->assertJsonCount(1);
        $this->asUser($b->owner)->getJson('/api/products/expiring')->assertJsonCount(0);
    }

    public function test_staff_only_count_stock_in_their_own_locations(): void
    {
        $shop = $this->shop('Ada', 4);
        $other = \App\Models\Warehouse::create(['business_id' => $shop->business->id, 'name' => 'Other', 'location' => 'Kano']);
        $date = now('Africa/Lagos')->addDays(5)->toDateString();
        DB::table('products')->where('id', $shop->product->id)->update(['expires_on' => $date]);
        DB::table('inventory')->insert(['business_id' => $shop->business->id, 'warehouse_id' => $other->id, 'product_id' => $shop->product->id, 'quantity' => 6]);
        $elsewhere = Product::create(['business_id' => $shop->business->id, 'name' => 'Elsewhere', 'unit' => 'pc', 'price' => 1, 'category' => 'X', 'low_stock_threshold' => 0, 'expires_on' => $date]);
        DB::table('inventory')->insert(['business_id' => $shop->business->id, 'warehouse_id' => $other->id, 'product_id' => $elsewhere->id, 'quantity' => 9]);

        $all = collect($this->asUser($shop->owner)->getJson('/api/products/expiring')->json());
        $this->assertSame([10, 9], [$all->firstWhere('id', $shop->product->id)['quantity'], $all->firstWhere('id', $elsewhere->id)['quantity']]);
        $rows = $this->asUser($shop->staff)->getJson('/api/products/expiring')->assertOk()->json();
        $this->assertCount(1, $rows);
        $this->assertSame(4, $rows[0]['quantity']);
    }
}
