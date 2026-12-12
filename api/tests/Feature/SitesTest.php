<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\StockFixtures;
use Tests\TestCase;

class SitesTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    /** A published store with one item that has two sizes. Returns the shop and its preview link. */
    private function live(): array
    {
        $shop = $this->shop('Ada');
        $item = $this->asUser($shop->owner)->postJson('/api/listings', [
            'name' => 'Tracksuit', 'category' => 'Clothing',
            'variants' => [
                ['colour' => 'Black', 'colourHex' => '#222226', 'size' => 'M', 'price' => 4500000],
                ['colour' => 'Black', 'colourHex' => '#222226', 'size' => 'L', 'price' => 4500000],
            ],
        ])->assertCreated()->json();
        DB::table('inventory')->insert(['business_id' => $shop->business->id, 'warehouse_id' => $shop->warehouse->id,
            'product_id' => $item['variants'][0]['id'], 'quantity' => 20]);
        $this->asUser($shop->owner)->putJson('/api/store', ['slug' => 'ada-style', 'template' => 'MARKET', 'whatsapp' => '0801 234 5678', 'whatsappEnabled' => true,
            'name' => 'Ada Style', 'bannerTitle' => 'Fresh stock', 'hours' => 'Mon to Sat, 9am to 6pm'])->assertOk();
        $this->asUser($shop->owner)->putJson('/api/store/delivery', ['pickupEnabled' => true, 'payOnDelivery' => true, 'areas' => []])->assertOk();
        $this->asUser($shop->owner)->postJson('/api/store/publish')->assertOk();
        $preview = $this->asUser($shop->owner)->getJson('/api/store')->json('previewUrl');

        return [$shop, $preview];
    }

    public function test_every_template_has_its_own_look(): void
    {
        [, $preview] = $this->live();

        foreach (array_keys(config('store_themes')) as $id) {
            $this->get("$preview&t=$id")->assertOk()->assertSee("t-$id", false)->assertSee('Tracksuit');
        }
        $this->get($preview.'&t=MARKET')->assertSee('Shop by category')->assertSee('Buying in bulk?');
        $this->get($preview.'&t=COUNTER')->assertSee('How to order')->assertSee('Mon to Sat, 9am to 6pm');
        $this->get($preview.'&t=BEAUTY')->assertSee('Choose shade');
        $this->get($preview.'&t=FASHION')->assertSee('Quick add');
        $this->get($preview.'&t=NOPE')->assertOk()->assertSee('t-MARKET', false); // unknown ids are ignored
    }

    public function test_the_owner_can_try_changes_on_the_preview_without_saving(): void
    {
        [$shop, $preview] = $this->live();

        $page = $this->get($preview.'&t=GADGETS&a=%23112233&n=Try+Name&m=Sale+today&bt=Big+news');
        $page->assertOk()->assertSee('t-GADGETS', false)->assertSee('#112233')->assertSee('Try Name')->assertSee('Sale today')->assertSee('Big news');
        $page->assertSee('t=GADGETS', false); // carried on the links, so browsing keeps the look

        $saved = $this->asUser($shop->owner)->getJson('/api/store');
        $saved->assertJsonPath('template', 'MARKET')->assertJsonPath('name', 'Ada Style');
        $this->get('/s/ada-style')->assertOk()->assertSee('t-MARKET', false)->assertDontSee('Try Name');
    }

    public function test_tried_values_are_checked_and_escaped(): void
    {
        [, $preview] = $this->live();

        $this->get($preview.'&a=red')->assertOk()->assertDontSee('--accent: red', false);
        $this->get($preview.'&n='.urlencode('<script>alert(1)</script>'))->assertOk()->assertDontSee('<script>alert(1)</script>', false);
        $this->get($preview.'&t[]=x&a[]=x&n[]=x')->assertOk();
        $long = $this->get($preview.'&n='.str_repeat('a', 400))->assertOk();
        // The long name is cut to 120 characters where the store shows its name. (The address itself is echoed in the bag form's return link, so the whole page can't be searched.)
        $long->assertSee('<title>'.str_repeat('a', 120).'</title>', false);
    }

    public function test_changes_in_the_address_do_nothing_without_a_valid_preview_link(): void
    {
        $this->live();

        $this->get('/s/ada-style?t=GADGETS&n=Hacked&a=%23112233')->assertOk()->assertSee('t-MARKET', false)->assertSee('<title>Ada Style</title>', false)->assertDontSee('--accent: #112233', false);
        $this->get('/s/ada-style?preview=9999999999.'.str_repeat('a', 64).'&n=Hacked')->assertOk()->assertSee('<title>Ada Style</title>', false);
    }

    public function test_only_the_preview_may_be_shown_inside_the_owners_app(): void
    {
        config(['stockwise.frontend_url' => 'https://app.example.com:8443']);
        [, $preview] = $this->live();

        $this->get($preview)->assertOk()->assertHeader('Content-Security-Policy');
        $this->assertStringContainsString("frame-ancestors https://app.example.com:8443", $this->get($preview)->headers->get('Content-Security-Policy'));
        $this->assertStringContainsString("frame-ancestors 'none'", $this->get('/s/ada-style')->headers->get('Content-Security-Policy'));
    }
}
