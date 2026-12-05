<?php

namespace Tests;

use App\Models\Business;
use App\Models\Membership;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

trait StockFixtures
{
    /** A business with an owner, a staff member, a warehouse and a product holding $units. */
    protected function shop(string $name = 'Ada', int $units = 10, int $threshold = 0): object
    {
        $business = Business::create(['name' => $name, 'slug' => Str::lower($name).Str::lower(Str::random(5))]);
        $warehouse = Warehouse::create(['business_id' => $business->id, 'name' => "$name store", 'location' => 'Abuja']);
        $product = Product::create(['business_id' => $business->id, 'name' => 'Rice', 'unit' => 'bag', 'price' => 5000,
            'cost_price' => 4000, 'category' => 'Food', 'low_stock_threshold' => $threshold]);
        DB::table('inventory')->insert(['business_id' => $business->id, 'warehouse_id' => $warehouse->id, 'product_id' => $product->id, 'quantity' => $units]);
        $owner = $this->member($business, 'OWNER_ADMIN');
        $staff = $this->member($business, 'STAFF');
        DB::table('warehouse_staff')->insert(['business_id' => $business->id, 'user_id' => $staff->id, 'warehouse_id' => $warehouse->id]);

        return (object) compact('business', 'warehouse', 'product', 'owner', 'staff');
    }

    protected function member(Business $business, string $role): User
    {
        $user = User::create(['name' => $role, 'email' => Str::lower(Str::random(10)).'@example.com', 'password' => 'long-test-password']);
        Membership::create(['business_id' => $business->id, 'user_id' => $user->id, 'role' => $role]);

        return $user;
    }

    protected function units(object $shop): int
    {
        return (int) DB::table('inventory')->where('warehouse_id', $shop->warehouse->id)->where('product_id', $shop->product->id)->value('quantity');
    }
}
