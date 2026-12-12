<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Support\Visits;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\OrderFixtures;
use Tests\TestCase;

class VisitorTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    private const PHONE = 'Mozilla/5.0 (Linux; Android 13; Tecno) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';

    private const LAPTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

    protected function setUp(): void
    {
        parent::setUp();
        config(['visits.behind_cloudflare' => true]);
    }

    private function visit(object $shop, string $agent = self::PHONE, array $headers = [], string $path = ''): void
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders(); // headers set for one visit must not carry over to the next
        $this->withHeaders($headers + ['User-Agent' => $agent])->get("/s/{$shop->slug}{$path}")->assertOk();
    }

    private function lagos(): array
    {
        return ['CF-IPCountry' => 'NG', 'CF-Region' => 'Lagos', 'CF-IPCity' => 'Ikeja', 'CF-IPLatitude' => '6.5966', 'CF-IPLongitude' => '3.3421'];
    }

    private function upgrade(object $shop, string $plan = 'STARTER'): void
    {
        Subscription::where('business_id', $shop->business->id)->update(['plan' => $plan, 'interval' => 'MONTHLY', 'status' => 'ACTIVE',
            'current_period_end' => now()->addDays(20), 'trial_ends_at' => null]);
    }

    private function rows(object $shop)
    {
        return DB::table('store_visits')->where('business_id', $shop->business->id);
    }

    public function test_a_visit_is_counted_with_a_rounded_place_and_no_ip(): void
    {
        $shop = $this->selling(5);
        $this->visit($shop, self::PHONE, $this->lagos() + ['Referer' => 'https://www.google.com/search?q=rice']);

        $row = $this->rows($shop)->first();
        $this->assertSame(['NG', 'Lagos', 'Ikeja', 'MOBILE', 'Google', 1], [$row->country, $row->region, $row->city, $row->device, $row->source, (int) $row->views]);
        $this->assertEquals([6.6, 3.3], [(float) $row->lat, (float) $row->lng]);
        $this->assertStringNotContainsString('127.0.0.1', json_encode($row));
    }

    public function test_the_same_visitor_on_the_same_day_is_one_visitor_with_more_views(): void
    {
        $shop = $this->selling(5);
        $this->visit($shop);
        $this->visit($shop, self::PHONE, [], '/p/rice');
        $this->visit($shop);
        $this->visit($shop, self::LAPTOP);

        $this->assertSame(2, $this->rows($shop)->count());
        $this->assertSame(4, (int) $this->rows($shop)->sum('views'));
    }

    public function test_bots_link_previews_drafts_and_missing_stores_are_not_counted(): void
    {
        $shop = $this->selling(5);
        foreach (['Googlebot/2.1 (+http://www.google.com/bot.html)', 'WhatsApp/2.23.20 A', 'facebookexternalhit/1.1', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'curl/8.4.0', ''] as $agent) {
            $this->visit($shop, $agent);
        }
        $this->assertSame(0, $this->rows($shop)->count());

        $this->app['auth']->forgetGuards();
        $this->withHeaders(['User-Agent' => self::PHONE])->get('/s/no-such-store')->assertNotFound();
        $this->post("/s/{$shop->slug}/cart", [], ['User-Agent' => self::PHONE]);
        $this->assertSame(0, DB::table('store_visits')->count());

        $shop->site->forceFill(['published_at' => null])->save();
        $this->app['auth']->forgetGuards();
        $this->withHeaders(['User-Agent' => self::PHONE])->get(\App\Support\PreviewLink::url($shop->site))->assertOk();
        $this->assertSame(0, DB::table('store_visits')->count());
    }

    public function test_location_headers_are_ignored_unless_behind_cloudflare(): void
    {
        config(['visits.behind_cloudflare' => false]);
        $shop = $this->selling(5);
        $this->visit($shop, self::PHONE, $this->lagos());

        $this->assertNull($this->rows($shop)->value('country'));
    }

    public function test_where_a_visitor_came_from(): void
    {
        $shop = $this->selling(5);
        $this->visit($shop, 'Mozilla/5.0 A', [], '?utm_source=whatsapp');
        $this->visit($shop, 'Mozilla/5.0 B', ['Referer' => 'https://l.instagram.com/?u=x']);
        $this->visit($shop, 'Mozilla/5.0 C', ['Referer' => 'http://localhost/s/'.$shop->slug]);
        $this->visit($shop, 'Mozilla/5.0 D', ['Referer' => 'https://blog.example.ng/best-shops']);
        $this->visit($shop, 'Mozilla/5.0 E', ['Referer' => 'https://forest.com/x']);

        $this->assertEqualsCanonicalizing(['WhatsApp', 'Instagram', 'Direct', 'blog.example.ng', 'forest.com'], $this->rows($shop)->pluck('source')->all());
    }

    public function test_odd_location_headers_are_ignored_not_trusted(): void
    {
        $shop = $this->selling(5);
        $this->visit($shop, 'Mozilla/5.0 A', ['CF-IPCountry' => 'XX', 'CF-IPLatitude' => '1', 'CF-IPLongitude' => '1']);
        $this->visit($shop, 'Mozilla/5.0 B', ['CF-IPCountry' => 'NG', 'CF-IPLatitude' => '999', 'CF-IPLongitude' => 'abc', 'CF-IPCity' => "  Abuja\t "]);

        $this->assertSame(0, $this->rows($shop)->whereNotNull('lat')->count());
        $this->assertNull($this->rows($shop)->where('device', 'DESKTOP')->whereNull('country')->first()?->city);
        $this->assertSame('Abuja', $this->rows($shop)->where('country', 'NG')->value('city'));
    }

    public function test_the_owner_reads_the_report_on_starter_and_up(): void
    {
        $shop = $this->selling(5);
        $this->visit($shop, self::PHONE, $this->lagos());
        $this->visit($shop, self::LAPTOP, ['CF-IPCountry' => 'GB', 'CF-IPCity' => 'London', 'CF-IPLatitude' => '51.5', 'CF-IPLongitude' => '-0.1'], '/p/rice');
        $this->visit($shop, 'Mozilla/5.0 Unknown');
        $this->upgrade($shop);

        $r = $this->asUser($shop->owner)->getJson('/api/visitors')->assertOk()->json();

        $this->assertSame([3, 3, 7], [$r['visitors'], $r['views'], count($r['daily'])]);
        $this->assertSame(['visitors' => 3, 'views' => 3], ['visitors' => end($r['daily'])['visitors'], 'views' => end($r['daily'])['views']]);
        $this->assertEqualsCanonicalizing(['NG', 'GB'], array_column($r['countries'], 'code'));
        $this->assertSame(1, $r['unknownPlace']);
        $this->assertSame('Ikeja', collect($r['places'])->firstWhere('country', 'NG')['city']);
        $this->assertSame([1, 2], [collect($r['devices'])->firstWhere('name', 'MOBILE')['visitors'], collect($r['devices'])->firstWhere('name', 'DESKTOP')['visitors']]);
        $this->asUser($shop->owner)->getJson('/api/visitors?days=30')->assertOk()->assertJsonCount(30, 'daily');
        $this->asUser($shop->owner)->getJson('/api/visitors?days=5')->assertUnprocessable();
    }

    public function test_free_plan_is_counted_but_cannot_read_and_only_the_owner_can(): void
    {
        $shop = $this->selling(5);
        Subscription::where('business_id', $shop->business->id)->update(['status' => 'FREE', 'plan' => 'FREE', 'trial_ends_at' => null, 'current_period_end' => null]);
        $this->visit($shop);

        $this->assertSame(1, $this->rows($shop)->count());
        $this->asUser($shop->owner)->getJson('/api/visitors')->assertStatus(402)->assertJson(['upgrade' => true]);

        $this->upgrade($shop, 'BUSINESS');
        $this->asUser($shop->staff)->getJson('/api/visitors')->assertForbidden();
        $this->asUser($shop->owner)->getJson('/api/visitors')->assertOk()->assertJson(['visitors' => 1]);
    }

    public function test_one_business_never_sees_another_businesss_visits(): void
    {
        $a = $this->selling(5);
        $b = $this->shop('Bola');
        $this->upgrade($b);
        $this->visit($a);

        $this->asUser($b->owner)->getJson('/api/visitors')->assertOk()->assertJson(['visitors' => 0, 'views' => 0]);
    }

    public function test_old_visits_are_cleared_after_90_days(): void
    {
        $shop = $this->selling(5);
        $this->visit($shop);
        $this->rows($shop)->update(['day' => now('Africa/Lagos')->subDays(91)->toDateString()]);
        DB::table('store_visits')->insert(['business_id' => $shop->business->id, 'day' => Visits::today(), 'visitor' => 'x', 'device' => 'MOBILE', 'source' => 'Direct']);

        $this->assertSame(1, Visits::prune());
        $this->assertSame(1, DB::table('store_visits')->count());
    }
}
