<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\StockFixtures;
use Tests\TestCase;

class StoreTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    private function listing(object $shop, array $extra = []): array
    {
        return $this->asUser($shop->owner)->postJson('/api/listings', $extra + [
            'name' => 'Tracksuit', 'category' => 'Clothing',
            'variants' => [
                ['colour' => 'Black', 'colourHex' => '#222226', 'size' => 'M', 'price' => 4500000],
                ['colour' => 'Black', 'colourHex' => '#222226', 'size' => 'L', 'price' => 4500000],
            ],
        ])->assertCreated()->json();
    }

    private function stock(object $shop, string $productId, int $units): void
    {
        DB::table('inventory')->insert(['business_id' => $shop->business->id, 'warehouse_id' => $shop->warehouse->id,
            'product_id' => $productId, 'quantity' => $units]);
    }

    /** A published fashion store with one two-variant item. */
    private function live(): object
    {
        $shop = $this->shop('Ada');
        $item = $this->listing($shop);
        $this->stock($shop, $item['variants'][0]['id'], 20);
        $this->asUser($shop->owner)->putJson('/api/store', ['slug' => 'ada-style', 'template' => 'FASHION', 'whatsapp' => '0801 234 5678', 'whatsappEnabled' => true])->assertOk();
        $this->asUser($shop->owner)->putJson('/api/store/delivery', ['pickupEnabled' => true, 'payOnDelivery' => true, 'areas' => []])->assertOk();
        $this->asUser($shop->owner)->postJson('/api/store/publish')->assertOk();
        $shop->item = $item;

        return $shop;
    }

    public function test_variants_are_ordinary_products(): void
    {
        $shop = $this->shop();
        $item = $this->listing($shop);

        $this->assertCount(2, $item['variants']);
        $this->assertSame('Tracksuit - Black / M', $item['variants'][0]['name']);
        $id = $item['variants'][0]['id'];
        $this->asUser($shop->owner)->postJson('/api/transactions/imports', ['supplierRef' => 'S1', 'allocations' => [
            ['productId' => $id, 'warehouseId' => $shop->warehouse->id, 'quantity' => 5],
        ]])->assertSuccessful();
        $this->asUser($shop->owner)->getJson("/api/listings/{$item['id']}")->assertOk()->assertJsonPath('variants.0.stock', 5);

        $this->asUser($shop->owner)->putJson("/api/listings/{$item['id']}", ['name' => 'Jogger'])->assertOk()
            ->assertJsonPath('slug', 'tracksuit');
        $this->assertSame('Jogger - Black / M', Product::withoutGlobalScope('business')->find($id)->name);
    }

    public function test_variant_rules(): void
    {
        $shop = $this->shop();
        $item = $this->listing($shop);
        $url = "/api/listings/{$item['id']}/variants";

        $this->asUser($shop->owner)->postJson($url, ['colour' => 'black', 'size' => 'm', 'price' => 1])->assertStatus(409);
        $this->asUser($shop->owner)->postJson($url, ['size' => 'XL'])->assertStatus(422);
        $this->asUser($shop->owner)->postJson($url, ['size' => 'XL', 'price' => -1])->assertStatus(422);
        foreach ([[[]], [['foo' => 1]], [['size' => 'S', 'price' => 1], []]] as $bad) {
            $this->asUser($shop->owner)->postJson('/api/listings', ['name' => 'x', 'category' => 'y', 'variants' => $bad])->assertStatus(422);
        }
        $added = $this->asUser($shop->owner)->postJson($url, ['colour' => 'BLACK', 'size' => 'XXL', 'price' => 1])->assertCreated()->json('variants');
        $this->assertSame(['Black'], array_values(array_unique(array_column($added, 'colour'))));
        // An existing product can join an item once.
        $this->asUser($shop->owner)->postJson($url, ['productId' => $shop->product->id, 'size' => 'S'])->assertCreated();
        $this->asUser($shop->owner)->postJson($url, ['productId' => $shop->product->id, 'size' => 'XS'])->assertStatus(409);
        // A failed variant leaves nothing half made.
        $before = DB::table('listings')->count();
        $this->asUser($shop->owner)->postJson('/api/listings', ['name' => 'Cap', 'category' => 'Caps',
            'variants' => [['size' => 'S', 'price' => 1], ['size' => 'S', 'price' => 1]]])->assertStatus(409);
        $this->assertSame($before, DB::table('listings')->count());
    }

    public function test_removing_an_item_keeps_products_and_stock(): void
    {
        $shop = $this->shop();
        $item = $this->asUser($shop->owner)->postJson('/api/listings', ['name' => 'Rice', 'category' => 'Food',
            'variants' => [['productId' => $shop->product->id]]])->assertCreated()->json();

        $this->asUser($shop->owner)->deleteJson("/api/listings/{$item['id']}")->assertOk();
        $this->assertSame(10, $this->units($shop));
        $this->assertNull(Product::withoutGlobalScope('business')->find($shop->product->id)->listing_id);
    }

    public function test_stores_stay_inside_their_business(): void
    {
        $ada = $this->shop('Ada');
        $bola = $this->shop('Bola');
        $item = $this->listing($ada);

        $this->asUser($bola->owner)->getJson('/api/listings')->assertOk()->assertJsonCount(0);
        $this->asUser($bola->owner)->getJson("/api/listings/{$item['id']}")->assertNotFound();
        $this->asUser($bola->owner)->deleteJson("/api/listings/{$item['id']}")->assertNotFound();
        $this->asUser($bola->owner)->postJson('/api/listings', ['name' => 'x', 'category' => 'y',
            'variants' => [['productId' => $ada->product->id]]])->assertStatus(422);
        $this->asUser($ada->staff)->getJson('/api/listings')->assertForbidden();
        $this->asUser($ada->staff)->putJson('/api/store', ['name' => 'x'])->assertForbidden();

        $this->asUser($ada->owner)->putJson('/api/store', ['slug' => 'taken-name'])->assertOk();
        $this->asUser($bola->owner)->putJson('/api/store', ['slug' => 'taken-name'])->assertStatus(422);
    }

    public function test_store_settings_rules(): void
    {
        $shop = $this->shop();
        foreach ([['slug' => 'api'], ['slug' => 'Bad Name'], ['accent' => '#ffee88'], ['accent' => 'red;}'], ['whatsapp' => '12'], ['template' => 'NOPE']] as $bad) {
            $this->asUser($shop->owner)->putJson('/api/store', $bad)->assertStatus(422);
        }
        $this->asUser($shop->owner)->putJson('/api/store', ['whatsapp' => '08012345678', 'accent' => '#3b3556'])
            ->assertOk()->assertJsonPath('whatsapp', '2348012345678')->assertJsonPath('published', false);
    }

    public function test_publishing_needs_a_way_to_order_and_a_product(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->postJson('/api/store/publish')->assertStatus(422);
        $this->asUser($shop->owner)->putJson('/api/store/delivery', ['pickupEnabled' => true, 'payOnDelivery' => true, 'areas' => []])->assertOk();
        $this->asUser($shop->owner)->postJson('/api/store/publish')->assertStatus(422); // no product yet
        $this->listing($shop);
        $this->asUser($shop->owner)->postJson('/api/store/publish')->assertOk()->assertJsonPath('published', true);
        $this->asUser($shop->owner)->putJson('/api/store/delivery', ['pickupEnabled' => true, 'payOnDelivery' => false, 'areas' => []])->assertOk();
        $this->asUser($shop->owner)->putJson('/api/store', ['name' => 'Ada'])->assertStatus(422); // nothing left to order with
        $this->asUser($shop->owner)->putJson('/api/store', ['whatsappEnabled' => true])->assertStatus(422); // no number yet
    }

    public function test_whatsapp_shows_only_when_switched_on(): void
    {
        $shop = $this->live();
        $page = "/s/ada-style/p/{$shop->item['slug']}?v={$shop->item['variants'][0]['id']}";
        $this->get($page)->assertSee('wa.me/2348012345678', false)->assertSee('Add to bag');
        $this->asUser($shop->owner)->putJson('/api/store', ['whatsappEnabled' => false])->assertOk()->assertJsonPath('whatsapp', '2348012345678');
        $this->get($page)->assertDontSee('wa.me', false)->assertSee('Add to bag');
        $this->get('/s/ada-style')->assertDontSee('wa.me', false);
    }

    public function test_a_published_address_is_never_released(): void
    {
        $shop = $this->live();
        $this->asUser($shop->owner)->putJson('/api/store', ['slug' => 'ada-new'])->assertStatus(422);
        $this->asUser($shop->owner)->postJson('/api/store/unpublish')->assertOk();
        $this->asUser($shop->owner)->putJson('/api/store', ['slug' => 'ada-new'])->assertStatus(422);
        $this->asUser($shop->owner)->putJson('/api/store', ['slug' => 'ada-style', 'name' => 'Ada Style'])->assertOk();
    }

    public function test_drafts_are_private_except_through_the_preview_link(): void
    {
        $shop = $this->shop();
        $this->listing($shop);
        $store = $this->asUser($shop->owner)->putJson('/api/store', ['slug' => 'ada-draft'])->assertOk()->json();

        $this->get('/s/ada-draft')->assertNotFound();
        $this->get('/s/ada-draft?preview=9999999999.'.str_repeat('a', 64))->assertNotFound();
        $this->get($store['previewUrl'])->assertOk()->assertSee('Tracksuit')->assertSee('noindex', false);
        $this->travel(3)->hours();
        $this->get($store['previewUrl'])->assertNotFound();
    }

    public function test_public_pages_show_what_shoppers_need_and_no_more(): void
    {
        $shop = $this->live();
        [$m, $l] = $shop->item['variants'];
        $this->asUser($shop->owner)->putJson("/api/listings/{$shop->item['id']}/variants/{$m['id']}", ['sku' => 'SECRET-SKU'])->assertOk();
        Product::withoutGlobalScope('business')->whereKey($m['id'])->update(['cost_price' => 1234500]);

        $this->get('/s/ada-style')->assertOk()->assertSee('Tracksuit')->assertSee('₦45,000')->assertSee('In stock')
            ->assertDontSee('SECRET-SKU')->assertDontSee('12,345')->assertDontSee('Rice');
        $page = "/s/ada-style/p/{$shop->item['slug']}";
        $this->get("$page?v={$m['id']}")->assertOk()->assertSee('In stock')->assertSee('wa.me/2348012345678', false)
            ->assertDontSee('SECRET-SKU');
        $this->get("$page?v={$l['id']}")->assertOk()->assertSee('Out of stock')->assertSee('Ask when it is back');
        $this->get("$page?v[]=x")->assertOk();
        $this->get('/s/ada-style?q=%25')->assertOk()->assertSee('Nothing found');
        $this->get('/s/ada-style?category=Clothing')->assertOk()->assertSee('Tracksuit');
        $this->get('/s/no-such-store')->assertNotFound();
    }

    public function test_hidden_items_and_other_stores_items_are_not_found(): void
    {
        $shop = $this->live();
        $bola = $this->shop('Bola');
        $other = $this->listing($bola, ['name' => 'Bola special']);

        $this->get("/s/ada-style/p/{$other['slug']}")->assertNotFound();
        $this->get('/s/ada-style')->assertDontSee('Bola special');
        $this->asUser($shop->owner)->putJson("/api/listings/{$shop->item['id']}", ['visible' => false])->assertOk();
        $this->get("/s/ada-style/p/{$shop->item['slug']}")->assertNotFound();
        $this->asUser($shop->owner)->postJson('/api/store/unpublish')->assertOk();
        $this->get('/s/ada-style')->assertNotFound();
    }

    public function test_seller_text_cannot_inject_html(): void
    {
        $shop = $this->live();
        $this->asUser($shop->owner)->putJson('/api/store', ['name' => '<script>alert(1)</script>', 'announcement' => '<img src=x>'])->assertOk();
        $this->asUser($shop->owner)->putJson("/api/listings/{$shop->item['id']}", ['description' => '"><script>alert(2)</script>'])->assertOk();

        foreach (['/s/ada-style', "/s/ada-style/p/{$shop->item['slug']}"] as $url) {
            $this->get($url)->assertOk()->assertDontSee('<script>', false)->assertDontSee('<img src=x>', false);
        }
    }

    public function test_photos_are_resaved_resized_and_deleted(): void
    {
        Storage::fake('public');
        $shop = $this->shop();
        $item = $this->listing($shop);
        $url = "/api/listings/{$item['id']}/photos";
        $json = ['Accept' => 'application/json'];

        $photo = $this->asUser($shop->owner)->post($url, ['photo' => UploadedFile::fake()->image('a.png', 3200, 1600), 'colour' => 'Black'], $json)
            ->assertCreated()->assertJsonPath('photos.0.width', 1600)->assertJsonPath('photos.0.height', 800)->json('photos.0');
        $files = Storage::disk('public')->allFiles();
        $this->assertCount(1, $files);
        $this->assertStringEndsWith('.jpg', $files[0]);

        $this->asUser($shop->owner)->post($url, ['photo' => UploadedFile::fake()->createWithContent('x.jpg', '<?php echo 1;')], $json)->assertStatus(422);
        $this->asUser($shop->owner)->deleteJson("$url/{$photo['id']}")->assertOk()->assertJsonCount(0, 'photos');
        $this->assertCount(0, Storage::disk('public')->allFiles());
    }

    public function test_replacing_the_logo_removes_the_old_file(): void
    {
        Storage::fake('public');
        $shop = $this->shop();
        foreach (['a.png', 'b.png'] as $name) {
            $this->asUser($shop->owner)->post('/api/store/images/logo', ['photo' => UploadedFile::fake()->image($name, 200, 200)], ['Accept' => 'application/json'])->assertOk();
        }
        $this->assertCount(1, Storage::disk('public')->allFiles());
    }

    public function test_sample_stores_open(): void
    {
        $this->artisan('store:demo')->assertSuccessful();
        foreach (['market', 'fashion', 'counter', 'gadgets', 'beauty', 'home'] as $design) {
            $this->get("/s/demo-$design")->assertOk()->assertSee('Sample');
        }
        $this->get('/s/demo-fashion/p/two-tone-tracksuit')->assertOk()->assertSee('Olive');
        $this->get('/s/demo-gadgets/p/smartphone-b')->assertOk()->assertSee('UK used');
        $this->get('/s/demo-home/p/dining-table-6-seats')->assertOk()->assertSee('about 21 days');
    }
}
