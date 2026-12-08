<?php

namespace Tests\Feature;

use App\Models\BillingPayment;
use App\Models\Notification;
use App\Models\Subscription;
use App\Support\Plans;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\StockFixtures;
use Tests\TestCase;

class BillingTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private array $verify = [];

    private array $charge = [];

    protected function setUp(): void
    {
        parent::setUp();
        config(['stockwise.paystack_secret' => 'sk_test_x']);
        $this->verify = [];
        $this->charge = ['status' => 'success', 'currency' => 'NGN', 'amount' => 450000];
        // Closures read these properties, so each test can change what Paystack says.
        Http::fake([
            'api.paystack.co/transaction/initialize' => Http::response(['status' => true, 'data' => ['authorization_url' => 'https://checkout.paystack.com/plan']]),
            'api.paystack.co/transaction/verify/*' => fn () => Http::response(['status' => true, 'data' => $this->verify]),
            'api.paystack.co/transaction/charge_authorization' => fn () => Http::response(['status' => true, 'data' => $this->charge]),
        ]);
    }

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    private function sub(object $shop): Subscription
    {
        return Subscription::where('business_id', $shop->business->id)->firstOrFail();
    }

    private function free(object $shop): void
    {
        Subscription::where('business_id', $shop->business->id)->update(['plan' => 'FREE', 'status' => 'EXPIRED', 'trial_ends_at' => null]);
    }

    private function active(object $shop, string $plan, \DateTimeInterface $end, array $extra = []): void
    {
        Subscription::where('business_id', $shop->business->id)->update(['plan' => $plan, 'interval' => 'MONTHLY', 'status' => 'ACTIVE',
            'current_period_end' => $end, 'trial_ends_at' => null] + $extra);
    }

    /** Starts a checkout and returns its reference, with Paystack ready to say it was paid. */
    private function checkout(object $shop, string $plan, string $interval, ?int $amount = null): string
    {
        $this->asUser($shop->owner)->postJson('/api/billing/checkout', ['plan' => $plan, 'interval' => $interval])
            ->assertOk()->assertJson(['url' => 'https://checkout.paystack.com/plan']);
        $payment = BillingPayment::orderByDesc('id')->firstOrFail();
        $this->verify = ['status' => 'success', 'currency' => 'NGN', 'amount' => $amount ?? $payment->amount,
            'customer' => ['email' => $shop->owner->email],
            'authorization' => ['reusable' => true, 'authorization_code' => 'AUTH_abc', 'last4' => '4081', 'brand' => 'visa']];

        return $payment->reference;
    }

    private function webhook(string $reference, ?string $signature = null)
    {
        $body = json_encode(['event' => 'charge.success', 'data' => ['id' => 777, 'reference' => $reference]]);

        return $this->call('POST', '/api/paystack/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_PAYSTACK_SIGNATURE' => $signature ?? hash_hmac('sha512', $body, 'sk_test_x'),
        ], $body);
    }

    private function notes(): array
    {
        return Notification::withoutGlobalScope('business')->where('type', 'BILLING')->pluck('message')->all();
    }

    public function test_only_the_owner_sees_billing(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->asUser($shop->staff)->getJson('/api/billing')->assertForbidden();
        $this->asUser($manager)->getJson('/api/billing')->assertForbidden();
        $this->asUser($shop->staff)->postJson('/api/billing/checkout', ['plan' => 'STARTER', 'interval' => 'MONTHLY'])->assertForbidden();

        $this->asUser($shop->owner)->getJson('/api/billing')->assertOk()
            ->assertJsonPath('plan', 'BUSINESS')->assertJsonPath('status', 'TRIALING')
            ->assertJsonPath('usage.0.key', 'warehouses')->assertJsonPath('usage.0.used', 1)->assertJsonPath('usage.0.limit', 5)
            ->assertJsonPath('usage.2.limit', null)->assertJsonCount(3, 'plans')->assertJsonMissingPath('card.code');
    }

    public function test_paying_activates_the_plan_and_saves_the_card(): void
    {
        $shop = $this->shop();
        $this->free($shop);
        $reference = $this->checkout($shop, 'STARTER', 'MONTHLY');
        $this->assertStringStartsWith('SB-', $reference);
        $this->assertSame(450000, BillingPayment::first()->amount);

        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $reference])
            ->assertOk()->assertJsonPath('paid', true)->assertJsonPath('plan', 'STARTER')->assertJsonPath('autoRenew', true)
            ->assertJsonPath('card.last4', '4081')->assertJsonCount(1, 'payments');

        $sub = $this->sub($shop);
        $this->assertSame(['STARTER', 'ACTIVE', 'AUTH_abc'], [$sub->plan, $sub->status, $sub->authorization_code]);
        $this->assertTrue($sub->current_period_end->between(now()->addDays(27), now()->addDays(32)));
        $this->assertCount(1, $this->notes());

        // Asking again, by browser or webhook, changes nothing.
        $end = $sub->current_period_end;
        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $reference])->assertOk();
        $this->webhook($reference)->assertOk();
        $this->webhook($reference)->assertOk();
        $this->assertTrue($this->sub($shop)->current_period_end->equalTo($end));
        $this->assertCount(1, $this->notes());
        $this->assertSame(1, DB::table('billing_events')->count());
    }

    public function test_nothing_is_believed_without_proof(): void
    {
        $shop = $this->shop();
        $this->free($shop);
        $reference = $this->checkout($shop, 'BUSINESS', 'YEARLY', 100); // Paystack reports far less than the price

        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $reference])->assertOk()->assertJsonPath('paid', false);
        $this->webhook($reference, 'forged')->assertUnauthorized();
        $this->webhook($reference)->assertOk();
        $this->assertSame('FREE', Plans::of($shop->business->id)['plan']);

        $this->verify = ['status' => 'abandoned'];
        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $reference])->assertJsonPath('paid', false);

        // Another business's, or an invented, reference is simply not found.
        $other = $this->shop('Bola');
        $this->asUser($other->owner)->postJson('/api/billing/confirm', ['reference' => $reference])->assertNotFound();
        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => 'SB-nope'])->assertNotFound();
    }

    public function test_the_webhook_alone_can_activate_a_plan(): void
    {
        $shop = $this->shop();
        $this->free($shop);
        $reference = $this->checkout($shop, 'BUSINESS', 'YEARLY'); // the owner never came back from Paystack

        $this->webhook($reference)->assertOk();
        $sub = $this->sub($shop);
        $this->assertSame(['BUSINESS', 'YEARLY'], [$sub->plan, $sub->interval]);
        $this->assertTrue($sub->current_period_end->between(now()->addDays(364), now()->addDays(367)));
    }

    public function test_paying_the_same_plan_again_adds_time_and_a_higher_plan_starts_now(): void
    {
        $shop = $this->shop();
        $end = now()->addDays(10);
        $this->active($shop, 'STARTER', $end);

        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $this->checkout($shop, 'STARTER', 'MONTHLY')])->assertOk();
        $this->assertTrue($this->sub($shop)->current_period_end->between($end->copy()->addDays(27), $end->copy()->addDays(32)));

        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $this->checkout($shop, 'BUSINESS', 'MONTHLY')])->assertOk();
        $sub = $this->sub($shop);
        $this->assertSame('BUSINESS', $sub->plan);
        $this->assertTrue($sub->current_period_end->between(now()->addDays(27), now()->addDays(32)));
    }

    public function test_a_lower_plan_waits_until_the_paid_one_ends(): void
    {
        $shop = $this->shop();
        $this->active($shop, 'BUSINESS', now()->addDays(10));
        $this->asUser($shop->owner)->postJson('/api/billing/checkout', ['plan' => 'STARTER', 'interval' => 'MONTHLY'])->assertStatus(422);
        $this->assertSame(0, BillingPayment::count());
        $this->asUser($shop->owner)->postJson('/api/billing/checkout', ['plan' => 'FREE', 'interval' => 'MONTHLY'])->assertStatus(422);
    }

    public function test_the_saved_card_is_charged_once_when_the_plan_is_about_to_end(): void
    {
        $shop = $this->shop();
        $end = now()->addHours(12);
        $this->active($shop, 'STARTER', $end, ['auto_renew' => true, 'authorization_code' => 'AUTH_abc', 'authorization_email' => 'owner@example.com']);
        $charges = fn () => Http::recorded(fn ($request) => str_contains($request->url(), 'charge_authorization'))->count();

        $this->artisan('billing:renew')->assertSuccessful();
        $this->artisan('billing:renew')->assertSuccessful(); // a second run must not charge again

        $this->assertSame(1, $charges());
        $this->assertTrue($this->sub($shop)->current_period_end->between($end->copy()->addDays(27), $end->copy()->addDays(32)));
        $this->assertSame(['RENEWAL', 'PAID'], [BillingPayment::first()->type, BillingPayment::first()->status]);

        // Not due yet, so nothing happens.
        $this->artisan('billing:renew')->assertSuccessful();
        $this->assertSame(1, $charges());
    }

    public function test_plans_not_set_to_renew_are_left_alone(): void
    {
        $shop = $this->shop();
        $this->active($shop, 'STARTER', now()->addHours(2), ['auto_renew' => false, 'authorization_code' => 'AUTH_abc', 'authorization_email' => 'o@example.com']);
        $this->artisan('billing:renew')->assertSuccessful();
        Http::assertNotSent(fn ($request) => str_contains($request->url(), 'charge_authorization'));
        $this->assertSame(0, BillingPayment::count());
        $this->assertCount(1, $this->notes()); // but the owner is told it is ending
        $this->artisan('billing:renew');
        $this->assertCount(1, $this->notes());
    }

    public function test_a_declined_card_starts_the_grace_period_then_the_plan_drops(): void
    {
        $shop = $this->shop();
        $end = now()->addHours(12);
        $this->active($shop, 'STARTER', $end, ['auto_renew' => true, 'authorization_code' => 'AUTH_abc', 'authorization_email' => 'o@example.com']);
        $this->charge = ['status' => 'failed', 'gateway_response' => 'Insufficient funds'];

        $this->artisan('billing:renew')->assertSuccessful();
        $sub = $this->sub($shop);
        $this->assertSame('PAST_DUE', $sub->status);
        $this->assertTrue($sub->grace_ends_at->equalTo($end->copy()->addDays(7)->startOfSecond()) || $sub->grace_ends_at->diffInSeconds($end->copy()->addDays(7)) < 2);
        $this->assertSame('FAILED', BillingPayment::first()->status);
        $this->assertSame('STARTER', Plans::of($shop->business->id)['plan']);
        $this->assertCount(1, $this->notes());

        // Tomorrow's retry is quiet. Once the grace is over, the plan is Free and nothing more is charged.
        $this->artisan('billing:renew');
        $this->assertCount(1, $this->notes());
        Subscription::where('business_id', $shop->business->id)->update(['current_period_end' => now()->subDays(8), 'grace_ends_at' => now()->subMinute()]);
        $this->artisan('billing:renew');
        $this->assertSame('EXPIRED', $this->sub($shop)->status);
        $this->assertSame('FREE', Plans::of($shop->business->id)['plan']);
    }

    public function test_a_trial_that_is_ending_is_announced_once(): void
    {
        $shop = $this->shop();
        Subscription::where('business_id', $shop->business->id)->update(['trial_ends_at' => now()->addDays(2)]);
        $this->artisan('billing:renew');
        $this->artisan('billing:renew');
        $this->assertCount(1, $this->notes());
    }

    public function test_automatic_renewal_needs_a_saved_card(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->postJson('/api/billing/auto-renew', ['enabled' => true])->assertStatus(422);

        $this->active($shop, 'STARTER', now()->addDays(20), ['auto_renew' => true, 'authorization_code' => 'AUTH_abc']);
        $this->asUser($shop->owner)->postJson('/api/billing/auto-renew', ['enabled' => false])->assertOk()->assertJsonPath('autoRenew', false);
        $this->asUser($shop->owner)->postJson('/api/billing/auto-renew', ['enabled' => true])->assertOk()->assertJsonPath('autoRenew', true);
    }

    public function test_paying_online_needs_paystack_to_be_set_up(): void
    {
        $shop = $this->shop();
        config(['stockwise.paystack_secret' => null]);
        $this->asUser($shop->owner)->postJson('/api/billing/checkout', ['plan' => 'STARTER', 'interval' => 'MONTHLY'])->assertStatus(503);
    }
}
