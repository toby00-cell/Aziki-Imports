<?php

namespace Tests;

use App\Models\DeliveryArea;
use App\Models\Listing;
use App\Models\StoreSite;
use App\Support\Cart;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

trait OrderFixtures
{
    use StockFixtures;

    /** A published store selling one ₦50,000 item, with pay on delivery and one delivery area. */
    protected function selling(int $units): object
    {
        $shop = $this->shop('Ada', $units);
        $shop->slug = 'ada-'.Str::lower(Str::random(6));
        $shop->site = StoreSite::create(['business_id' => $shop->business->id, 'slug' => $shop->slug, 'name' => 'Ada', 'template' => 'MARKET',
            'whatsapp' => '2348012345678', 'pay_on_delivery' => true, 'pickup_enabled' => true, 'paystack_subaccount' => 'ACCT_test',
            'published_at' => now(), 'first_published_at' => now()]);
        $listing = Listing::create(['business_id' => $shop->business->id, 'name' => 'Rice', 'slug' => 'rice', 'category' => 'Food',
            'fulfilment' => 'IN_STOCK', 'visible' => true]);
        DB::table('products')->where('id', $shop->product->id)->update(['listing_id' => $listing->id, 'price' => 5_000_000]);
        $shop->area = DeliveryArea::create(['business_id' => $shop->business->id, 'name' => 'Wuse', 'fee' => 150_000]);

        return $shop;
    }

    protected function checkout(object $shop, int $quantity, array $changes = [])
    {
        $this->app['auth']->forgetGuards();

        return $this->withUnencryptedCookie(Cart::name($shop->site), "{$shop->product->id}:{$quantity}")
            ->post("/s/{$shop->slug}/checkout", $changes + ['name' => 'Chidi', 'phone' => '08012345678', 'email' => '',
                'delivery' => $shop->area->id, 'address' => '5 Sample Street', 'note' => '', 'payment' => 'ON_DELIVERY', 'key' => Str::random(32)]);
    }

    protected function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }
}
