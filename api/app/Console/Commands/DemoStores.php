<?php

namespace App\Console\Commands;

use App\Models\Business;
use App\Models\DeliveryArea;
use App\Models\Listing;
use App\Models\Product;
use App\Models\StoreSite;
use App\Models\Warehouse;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Makes one sample store for each design, so they can be seen in a browser. */
class DemoStores extends Command
{
    protected $signature = 'store:demo';

    protected $description = 'Create sample stores for local viewing';

    public function handle(): int
    {
        if (! app()->environment('local', 'testing')) {
            $this->error('Sample stores are only for your own computer.');

            return self::FAILURE;
        }

        foreach ($this->samples() as $template => [$name, $banner, $items]) {
            $slug = 'demo-'.Str::lower($template);
            if (! StoreSite::withoutGlobalScope('business')->where('slug', $slug)->exists()) {
                DB::transaction(fn () => $this->build($template, $slug, $name, $banner, $items));
            }
            $this->checkoutSettings($slug);
            $this->line(route('store.home', $slug));
        }

        return self::SUCCESS;
    }

    /** Delivery areas and pay on delivery, so ordering can be tried without Paystack. */
    private function checkoutSettings(string $slug): void
    {
        $sites = StoreSite::withoutGlobalScope('business')->where('slug', $slug);
        $site = (clone $sites)->firstOrFail();
        $sites->update(['pay_on_delivery' => true, 'pickup_enabled' => true, 'whatsapp_enabled' => false]);
        foreach (['Wuse and Garki' => 150000, 'Gwarinpa and Kubwa' => 250000] as $name => $fee) {
            DeliveryArea::withoutGlobalScope('business')->firstOrCreate(['business_id' => $site->business_id, 'name' => $name], ['fee' => $fee]);
        }
    }

    private function build(string $template, string $slug, string $name, string $banner, array $items): void
    {
        $business = Business::create(['name' => $name, 'slug' => $slug.'-'.Str::lower(Str::random(6))]);
        $warehouse = Warehouse::create(['business_id' => $business->id, 'name' => 'Shop', 'location' => 'Abuja']);
        StoreSite::create(['business_id' => $business->id, 'slug' => $slug, 'name' => $name, 'template' => $template,
            'banner_title' => $banner, 'banner_text' => 'Sample store with made-up products.', 'whatsapp' => '2348000000000',
            'address' => 'Sample address, Abuja', 'published_at' => now(), 'first_published_at' => now()]);

        foreach ($items as [$title, $category, $naira, $variants, $extra]) {
            $listing = Listing::create($extra + ['business_id' => $business->id, 'name' => $title, 'slug' => Str::slug($title),
                'category' => $category, 'fulfilment' => 'IN_STOCK', 'visible' => true]);
            foreach ($variants as [$colour, $hex, $size, $units]) {
                $product = Product::create(['business_id' => $business->id, 'listing_id' => $listing->id,
                    'name' => implode(' - ', array_filter([$title, $colour, $size])), 'category' => $category, 'unit' => 'pc',
                    'price' => $naira * 100, 'colour' => $colour, 'colour_hex' => $hex, 'size' => $size,
                    'low_stock_threshold' => 2, 'published' => true]);
                DB::table('inventory')->insert(['business_id' => $business->id, 'warehouse_id' => $warehouse->id,
                    'product_id' => $product->id, 'quantity' => $units]);
            }
        }
    }

    private function samples(): array
    {
        $one = fn (int $units) => [[null, null, null, $units]];

        return [
            'MARKET' => ['Sample Provisions', 'Foodstuff and household goods, delivered', [
                ['Long grain rice, 25kg bag', 'Grains', 38000, $one(12), []],
                ['Vegetable oil, 5 litres', 'Cooking oil', 16500, $one(3), []],
                ['Powdered milk, 900g tin', 'Drinks', 9200, $one(0), []],
            ]],
            'FASHION' => ['Sample Boutique', 'New tracksuits and denim', [
                ['Two-tone tracksuit', 'Tracksuits', 45000, [['Black', '#222226', 'M', 8], ['Black', '#222226', 'L', 2], ['Olive', '#6f7350', 'M', 0], ['Olive', '#6f7350', 'XL', 5]], ['details' => 'Size guide: add your measurements here.']],
                ['Straight leg jeans', 'Jeans', 24000, [['Blue', '#2f4668', '30', 6], ['Blue', '#2f4668', '32', 4], ['Blue', '#2f4668', '34', 0]], []],
            ]],
            'COUNTER' => ['Sample Kitchen', 'Home-cooked meals and small chops', [
                ['Jollof rice and chicken', 'Meals', 4500, $one(20), ['description' => 'With fried plantain']],
                ['Egusi soup, 2 litres', 'Soups', 13000, $one(0), ['fulfilment' => 'MADE_TO_ORDER', 'lead_days' => 1]],
            ]],
            'GADGETS' => ['Sample Gadgets', 'Phones with the condition and warranty stated', [
                ['Smartphone A', 'Phones', 210000, [['Black', '#111111', '128GB', 4], ['Black', '#111111', '256GB', 1]], ['item_condition' => 'NEW', 'warranty' => '1 year warranty']],
                ['Smartphone B', 'Phones', 185000, $one(2), ['item_condition' => 'UK_USED', 'warranty' => '3 month warranty']],
            ]],
            'BEAUTY' => ['Sample Beauty', 'Find your shade', [
                ['Matte lipstick', 'Makeup', 6500, [['Berry', '#8f2d4e', null, 9], ['Brick', '#a8380f', null, 3], ['Nude', '#b58872', null, 0]], []],
                ['Face cream, 50ml', 'Skin care', 11000, $one(7), []],
            ]],
            'HOME' => ['Sample Home', 'Furniture in stock, or made to your size', [
                ['Accent chair', 'Living room', 85000, $one(4), ['details' => '70cm wide, 85cm high']],
                ['Dining table, 6 seats', 'Dining', 240000, $one(0), ['fulfilment' => 'MADE_TO_ORDER', 'lead_days' => 21]],
            ]],
        ];
    }
}
