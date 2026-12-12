<?php

namespace Tests\Feature;

use App\Models\Invite;
use App\Models\Product;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Plans;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\OrderFixtures;
use Tests\TestCase;

class PlansTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    private function on(object $shop, string $plan): void
    {
        $changes = $plan === 'FREE'
            ? ['plan' => 'FREE', 'status' => 'EXPIRED', 'current_period_end' => null]
            : ['plan' => $plan, 'status' => 'ACTIVE', 'interval' => 'MONTHLY', 'current_period_end' => now()->addMonth(), 'trial_ends_at' => null];
        Subscription::where('business_id', $shop->business->id)->update($changes);
    }

    private function product(object $shop, string $name): array
    {
        return ['name' => $name, 'category' => 'Food', 'price' => 100000];
    }

    public function test_a_new_business_gets_the_business_plan_for_two_weeks(): void
    {
        $shop = $this->shop();
        $plan = Plans::of($shop->business->id);
        $this->assertSame(['BUSINESS', 'TRIALING'], [$plan['plan'], $plan['status']]);
        $this->assertTrue($plan['endsAt']->between(now()->addDays(13), now()->addDays(14)->addMinute()));

        Subscription::where('business_id', $shop->business->id)->update(['trial_ends_at' => now()->subMinute()]);
        $plan = Plans::of($shop->business->id);
        $this->assertSame(['FREE', 'TRIAL_ENDED'], [$plan['plan'], $plan['status']]);
    }

    public function test_complimentary_businesses_keep_everything(): void
    {
        $shop = $this->shop();
        Subscription::where('business_id', $shop->business->id)->update(['status' => 'COMPLIMENTARY', 'trial_ends_at' => null]);
        $this->assertSame(['BUSINESS', null], [Plans::of($shop->business->id)['plan'], Plans::of($shop->business->id)['endsAt']]);
    }

    public function test_a_failed_renewal_keeps_the_plan_for_the_grace_period_only(): void
    {
        $shop = $this->shop();
        $id = $shop->business->id;
        Subscription::where('business_id', $id)->update(['plan' => 'STARTER', 'status' => 'PAST_DUE', 'current_period_end' => now()->subDay(),
            'grace_ends_at' => now()->addDays(6), 'trial_ends_at' => null]);
        $this->assertSame(['STARTER', 'GRACE'], [Plans::of($id)['plan'], Plans::of($id)['status']]);

        Subscription::where('business_id', $id)->update(['grace_ends_at' => now()->subMinute()]);
        $this->assertSame(['FREE', 'EXPIRED'], [Plans::of($id)['plan'], Plans::of($id)['status']]);
    }

    public function test_free_limits_are_enforced_by_the_api(): void
    {
        $shop = $this->shop(); // one product, one location, owner and one staff member
        $this->on($shop, 'FREE');
        $owner = $this->asUser($shop->owner);

        for ($i = 1; $i < 30; $i++) {
            Product::create(['business_id' => $shop->business->id, 'name' => "P$i", 'unit' => 'pc', 'price' => 100, 'category' => 'Food']);
        }
        $owner->postJson('/api/products', $this->product($shop, 'One too many'))->assertStatus(402)->assertJson(['upgrade' => true]);

        // Archived products don't count, so the place is free again.
        DB::table('products')->where('name', 'P1')->update(['archived_at' => now()]);
        $this->asUser($shop->owner)->postJson('/api/products', $this->product($shop, 'Fits'))->assertCreated();

        $this->asUser($shop->owner)->postJson('/api/warehouses', ['name' => 'Second', 'location' => 'Kano'])->assertStatus(402);
        $this->asUser($shop->owner)->postJson('/api/invites', ['email' => 'new@example.com', 'role' => 'STAFF', 'warehouseIds' => []])->assertStatus(402);
        $this->assertSame(1, DB::table('warehouses')->where('business_id', $shop->business->id)->count());
    }

    public function test_starter_counts_pending_invitations_and_lets_one_be_replaced(): void
    {
        $shop = $this->shop(); // owner + staff = 2 of 3
        $this->on($shop, 'STARTER');
        $invite = fn (string $email) => $this->asUser($shop->owner)->postJson('/api/invites', ['email' => $email, 'role' => 'STAFF', 'warehouseIds' => []]);

        $invite('a@example.com')->assertCreated();
        $invite('a@example.com')->assertCreated(); // a new link to the same person replaces the old, taking no extra place
        $invite('b@example.com')->assertStatus(402);

        $this->asUser($shop->owner)->postJson('/api/warehouses', ['name' => 'Second', 'location' => 'Kano'])->assertCreated();
        $this->asUser($shop->owner)->postJson('/api/warehouses', ['name' => 'Third', 'location' => 'Jos'])->assertStatus(402);
    }

    public function test_dropping_to_a_smaller_plan_deletes_nothing_but_blocks_adding(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->postJson('/api/warehouses', ['name' => 'Second', 'location' => 'Kano'])->assertCreated();
        $this->asUser($shop->owner)->postJson('/api/warehouses', ['name' => 'Third', 'location' => 'Jos'])->assertCreated();

        $this->on($shop, 'FREE');
        $this->asUser($shop->owner)->getJson('/api/warehouses')->assertOk()->assertJsonCount(3);
        $this->asUser($shop->owner)->postJson('/api/warehouses', ['name' => 'Fourth', 'location' => 'Ibadan'])->assertStatus(402);
    }

    public function test_an_invitation_cannot_be_accepted_once_the_team_has_no_room(): void
    {
        $shop = $this->shop();
        Invite::create(['business_id' => $shop->business->id, 'email' => 'late@example.com', 'role' => 'STAFF', 'warehouse_ids' => [],
            'token_hash' => hash('sha256', 'tok'), 'expires_at' => now()->addDay()]);
        $this->on($shop, 'FREE');

        $this->postJson('/api/invites/accept', ['token' => 'tok', 'name' => 'Late', 'password' => 'long-test-password'])
            ->assertStatus(402);
        $this->assertNull(User::where('email', 'late@example.com')->first()); // nothing was created
        $this->assertNull(Invite::withoutGlobalScope('business')->first()->accepted_at);

        $this->on($shop, 'BUSINESS');
        $this->postJson('/api/invites/accept', ['token' => 'tok', 'name' => 'Late', 'password' => 'long-test-password'])->assertOk();
        $this->assertSame(3, DB::table('memberships')->where('business_id', $shop->business->id)->count());
    }

    public function test_requests_and_reconciliation_need_the_right_plan(): void
    {
        $shop = $this->shop();
        $this->on($shop, 'FREE');
        $this->asUser($shop->staff)->getJson('/api/requests/mine')->assertStatus(402);
        $this->asUser($shop->owner)->getJson('/api/requests')->assertStatus(402);
        $this->asUser($shop->owner)->getJson('/api/reconciliation')->assertStatus(402);
        $this->asUser($shop->owner)->getJson('/api/alerts')->assertOk(); // low-stock alerts are for everyone

        $this->on($shop, 'STARTER');
        $this->asUser($shop->staff)->getJson('/api/requests/mine')->assertOk();
        $this->asUser($shop->owner)->getJson('/api/requests')->assertOk();
        $this->asUser($shop->owner)->getJson('/api/reconciliation')->assertStatus(402);

        $this->on($shop, 'BUSINESS');
        $this->asUser($shop->owner)->getJson('/api/reconciliation')->assertOk();
    }

    public function test_unusual_withdrawal_alerts_are_business_only(): void
    {
        $shop = $this->shop();
        $id = $shop->business->id;
        $this->on($shop, 'FREE');
        $this->assertFalse(Plans::allows($id, 'advanced'));
        $this->on($shop, 'STARTER');
        $this->assertFalse(Plans::allows($id, 'advanced'));
        $this->on($shop, 'BUSINESS');
        $this->assertTrue(Plans::allows($id, 'advanced'));
    }

    public function test_templates_and_the_badge_follow_the_plan(): void
    {
        $shop = $this->selling(5);
        $fashion = config('store_themes.FASHION.accent');
        $market = config('store_themes.MARKET.accent');

        $this->on($shop, 'FREE');
        $this->asUser($shop->owner)->putJson('/api/store', ['template' => 'FASHION'])->assertStatus(402);
        $this->asUser($shop->owner)->putJson('/api/store', ['template' => 'MARKET'])->assertOk(); // the free one is always allowed
        $this->asUser($shop->owner)->getJson('/api/store')->assertJsonPath('templates.1.locked', true)->assertJsonPath('templates.0.locked', false);
        $this->get("/s/{$shop->slug}")->assertOk()->assertSee('Store made with Thousnd Business');

        $this->on($shop, 'STARTER');
        $this->asUser($shop->owner)->putJson('/api/store', ['template' => 'FASHION'])->assertOk()->assertJsonPath('template', 'FASHION');
        $this->get("/s/{$shop->slug}")->assertOk()->assertSee($fashion)->assertDontSee('Store made with Thousnd Business');

        // Back to Free: the store shows the free look, and remembers the choice for later.
        $this->on($shop, 'FREE');
        $this->get("/s/{$shop->slug}")->assertOk()->assertSee($market)->assertDontSee($fashion)->assertSee('Store made with Thousnd Business');
        $this->assertSame('FASHION', $shop->site->fresh()->template);
        $this->asUser($shop->owner)->putJson('/api/store', ['template' => 'FASHION'])->assertOk(); // unchanged, so allowed
    }
}
