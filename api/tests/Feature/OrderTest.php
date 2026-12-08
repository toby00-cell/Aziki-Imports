<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Support\Cart;
use App\Support\CurrentBusiness;
use App\Support\Holds;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\OrderFixtures;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['stockwise.paystack_secret' => null]); // never the key in your .env
    }

    private function order(): Order
    {
        return Order::withoutGlobalScope('business')->latest()->orderByDesc('id')->firstOrFail();
    }

    private function movements(): int
    {
        return DB::table('stock_transactions')->where('source', 'ONLINE_ORDER')->count();
    }

    private array $verify = [];

    private bool $faked = false;

    private function fakePaystack(array $verify = []): void
    {
        $this->verify = $verify;
        if ($this->faked) {
            return; // a second Http::fake would not replace the first
        }
        $this->faked = true;
        config(['stockwise.paystack_secret' => 'sk_test_x']);
        Http::fake([
            'api.paystack.co/transaction/initialize' => Http::response(['status' => true, 'data' => ['authorization_url' => 'https://checkout.paystack.com/abc']]),
            'api.paystack.co/transaction/verify/*' => fn () => Http::response(['status' => true, 'data' => $this->verify + [
                'status' => 'success', 'currency' => 'NGN', 'amount' => $this->order()->total]]),
        ]);
    }

    private function reference(): string
    {
        return DB::table('order_payments')->orderByDesc('id')->value('reference');
    }

    private function webhook(string $reference, ?string $signature = null)
    {
        $body = json_encode(['event' => 'charge.success', 'data' => ['reference' => $reference]]);

        return $this->call('POST', '/api/paystack/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_PAYSTACK_SIGNATURE' => $signature ?? hash_hmac('sha512', $body, 'sk_test_x'),
        ], $body);
    }

    public function test_adding_to_the_bag(): void
    {
        $shop = $this->selling(2);
        $url = "/s/{$shop->slug}/cart";
        $cookie = Cart::name($shop->site);

        $this->post($url, ['product' => $shop->product->id])->assertStatus(303)->assertPlainCookie($cookie, "{$shop->product->id}:1");
        // Never more than there is.
        $this->post($url, ['product' => $shop->product->id, 'quantity' => 40])->assertPlainCookie($cookie, "{$shop->product->id}:2");
        $this->post($url, ['product' => 'nope'])->assertNotFound();
        $this->post($url, ['product' => $shop->product->id], ['Origin' => 'https://evil.example'])->assertForbidden();
        $this->post($url, ['product' => $shop->product->id, 'back' => 'https://evil.example/'])->assertRedirect("$url?notice=added");
        $this->withUnencryptedCookie($cookie, "{$shop->product->id}:2")->get($url)->assertOk()->assertSee('Your bag')->assertSee('₦100,000');
    }

    public function test_pay_on_delivery_holds_stock_until_the_seller_accepts(): void
    {
        $shop = $this->selling(5);
        $this->checkout($shop, 2)->assertStatus(303);
        $order = $this->order();

        $this->assertSame(['ON_DELIVERY', 'NEW', 'PENDING', 10_150_000], [$order->payment_method, $order->fulfillment_status, $order->payment_status, $order->total]);
        $this->assertSame(5, $this->units($shop)); // held, not yet deducted
        $this->assertSame(2, Holds::quantities($shop->business->id, [$shop->product->id])[$shop->product->id]);
        $this->get("/s/{$shop->slug}/order/{$order->token}")->assertOk()->assertSee('Order sent');
        $this->get("/s/{$shop->slug}/order/".Str::random(40))->assertNotFound();

        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/status", ['status' => 'PREPARING'])->assertOk();
        $this->assertSame(3, $this->units($shop));
        $this->assertSame([], Holds::quantities($shop->business->id, [$shop->product->id]));
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/status", ['status' => 'PREPARING'])->assertStatus(409);
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/status", ['status' => 'COMPLETED'])->assertStatus(409);
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/paid")->assertOk();
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/status", ['status' => 'COMPLETED'])->assertOk();
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/cancel", ['reason' => 'x'])->assertStatus(409);
    }

    public function test_held_units_cannot_be_ordered_again_until_the_hold_lapses(): void
    {
        $shop = $this->selling(2);
        $this->checkout($shop, 2)->assertStatus(303);
        $this->checkout($shop, 1, ['phone' => '08099999999'])->assertStatus(409)->assertSee('sold out');
        $this->assertSame(1, DB::table('orders')->count());

        $this->travel(49)->hours();
        $this->checkout($shop, 2, ['phone' => '08099999999'])->assertStatus(303);
        // The older order can no longer take units that are now held for someone else.
        $old = Order::withoutGlobalScope('business')->orderBy('created_at')->first();
        $this->asUser($shop->owner)->postJson("/api/orders/{$old->id}/status", ['status' => 'PREPARING'])->assertStatus(409);
        $this->assertSame(2, $this->units($shop));
    }

    public function test_a_double_submit_makes_one_order(): void
    {
        $shop = $this->selling(5);
        $key = Str::random(32);
        $this->checkout($shop, 1, ['key' => $key])->assertStatus(303);
        $this->checkout($shop, 1, ['key' => $key])->assertStatus(303);
        $this->assertSame(1, DB::table('orders')->count());
    }

    public function test_checkout_rules(): void
    {
        $shop = $this->selling(5);
        $this->checkout($shop, 1, ['name' => ''])->assertStatus(422);
        $this->checkout($shop, 1, ['payment' => 'ONLINE', 'email' => 'a@example.com'])->assertStatus(422); // Paystack not set up
        $this->checkout($shop, 1, ['delivery' => 'someone-elses-area'])->assertStatus(409);
        $this->checkout($shop, 1, ['address' => ''])->assertStatus(422);
        $this->asUser($shop->owner)->putJson('/api/store/delivery', ['pickupEnabled' => true, 'payOnDelivery' => false, 'areas' => []])->assertOk();
        $this->checkout($shop, 1, ['delivery' => 'pickup'])->assertStatus(422);
        $this->assertSame(0, DB::table('orders')->count());
    }

    public function test_one_phone_cannot_tie_up_a_shop(): void
    {
        $shop = $this->selling(10);
        foreach (['08012345678', '+234 801 234 5678', '2348012345678'] as $phone) {
            $this->checkout($shop, 1, ['phone' => $phone])->assertStatus(303);
        }
        $this->checkout($shop, 1)->assertStatus(409);
    }

    public function test_cancelling_returns_stock_and_logs_it(): void
    {
        $shop = $this->selling(5);
        $this->checkout($shop, 2);
        $order = $this->order();
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/status", ['status' => 'PREPARING'])->assertOk();
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/cancel", ['reason' => 'Buyer changed mind'])
            ->assertOk()->assertJsonPath('refundNeeded', false)->assertJsonPath('cancelled', true);
        $this->assertSame(5, $this->units($shop));
        $this->assertSame(2, $this->movements()); // one out, one back
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/cancel", ['reason' => 'again'])->assertStatus(409);
        $this->assertSame(5, $this->units($shop));
    }

    public function test_online_payment_deducts_stock_once(): void
    {
        $this->fakePaystack();
        $shop = $this->selling(5);
        $this->checkout($shop, 2, ['payment' => 'ONLINE', 'email' => 'buyer@example.com'])
            ->assertStatus(303)->assertRedirect('https://checkout.paystack.com/abc');
        Http::assertSent(fn ($r) => $r['amount'] === 10_150_000 && $r['subaccount'] === 'ACCT_test' && $r['bearer'] === 'subaccount');
        $this->assertSame(5, $this->units($shop));
        $order = $this->order();
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/status", ['status' => 'PREPARING'])->assertStatus(409);
        $this->asUser($shop->owner)->postJson("/api/orders/{$order->id}/paid")->assertStatus(409);

        $reference = $this->reference();
        $this->webhook($reference)->assertOk();
        $this->webhook($reference)->assertOk();
        $this->get("/s/{$shop->slug}/paid?reference={$reference}")->assertRedirect(route('store.order', [$shop->slug, $order->token]));

        $this->assertSame(3, $this->units($shop));
        $this->assertSame(1, $this->movements());
        $this->assertSame(['PAID', 'PAID', false], [$this->order()->payment_status, $this->order()->fulfillment_status, $this->order()->stock_issue]);
    }

    public function test_payment_claims_are_not_believed_without_proof(): void
    {
        $this->fakePaystack(['amount' => 100]);
        $shop = $this->selling(5);
        $this->checkout($shop, 1, ['payment' => 'ONLINE', 'email' => 'buyer@example.com']);
        $reference = $this->reference();

        $this->webhook($reference, 'forged')->assertUnauthorized();
        $this->webhook($reference)->assertOk(); // Paystack reports a smaller amount
        $this->webhook('SW-unknown')->assertOk();
        $this->assertSame('PENDING', $this->order()->payment_status);
        $this->assertSame(5, $this->units($shop));
    }

    public function test_a_late_payment_cannot_take_someone_elses_hold(): void
    {
        $this->fakePaystack();
        $shop = $this->selling(1);
        $this->checkout($shop, 1, ['payment' => 'ONLINE', 'email' => 'a@example.com']);
        $late = $this->reference();
        $first = $this->order();

        $this->travel(31)->minutes();
        $this->checkout($shop, 1, ['phone' => '08099999999'])->assertStatus(303);
        $this->fakePaystack(['amount' => $first->total]);
        $this->webhook($late)->assertOk();

        $first = Order::withoutGlobalScope('business')->find($first->id);
        $this->assertTrue($first->isPaid());
        $this->assertTrue($first->stock_issue);
        $this->assertSame(1, $this->units($shop));
        // Nor can the seller hand it the unit that is held for the newer order.
        $this->asUser($shop->owner)->postJson("/api/orders/{$first->id}/status", ['status' => 'PREPARING'])->assertStatus(409);
        $this->assertSame(1, $this->units($shop));
    }

    public function test_paying_again_checks_the_earlier_attempt_first(): void
    {
        $this->fakePaystack();
        $shop = $this->selling(5);
        $this->checkout($shop, 1, ['payment' => 'ONLINE', 'email' => 'a@example.com']);
        $order = $this->order();

        $this->post("/s/{$shop->slug}/order/{$order->token}/pay")->assertRedirect(route('store.order', [$shop->slug, $order->token]));
        $this->assertTrue($this->order()->isPaid());
        $this->assertSame(1, DB::table('order_payments')->count());
        $this->assertSame(4, $this->units($shop));
    }

    public function test_orders_stay_inside_their_business(): void
    {
        $shop = $this->selling(5);
        $this->checkout($shop, 1);
        $order = $this->order();
        $bola = $this->shop('Bola');

        $this->asUser($bola->owner)->getJson('/api/orders')->assertOk()->assertJsonCount(0);
        $this->asUser($bola->owner)->getJson("/api/orders/{$order->id}")->assertNotFound();
        $this->asUser($bola->owner)->postJson("/api/orders/{$order->id}/cancel", ['reason' => 'x'])->assertNotFound();
        $this->asUser($shop->staff)->getJson('/api/orders')->assertForbidden();
        $this->asUser($shop->owner)->getJson('/api/orders')->assertOk()->assertJsonCount(1);
    }

    public function test_only_the_owner_with_the_password_changes_the_payout_account(): void
    {
        config(['stockwise.paystack_secret' => 'sk_test_x']);
        Http::fake([
            'api.paystack.co/bank/resolve*' => Http::response(['status' => true, 'data' => ['account_name' => 'ADA STORES']]),
            'api.paystack.co/bank*' => Http::response(['status' => true, 'data' => [['code' => '058', 'name' => 'GTBank']]]),
            'api.paystack.co/subaccount' => Http::response(['status' => true, 'data' => ['subaccount_code' => 'ACCT_new']], 201),
        ]);
        $shop = $this->shop();
        $this->asUser($shop->owner)->putJson('/api/store', ['name' => 'Ada'])->assertOk();
        $body = ['bankCode' => '058', 'accountNumber' => '0123456789', 'password' => 'long-test-password'];

        $this->asUser($this->member($shop->business, 'MANAGER'))->putJson('/api/store/payout', $body)->assertForbidden();
        $this->asUser($shop->owner)->putJson('/api/store/payout', ['password' => 'wrong'] + $body)->assertStatus(422);
        $this->asUser($shop->owner)->putJson('/api/store/payout', $body)->assertOk()
            ->assertJsonPath('payout.accountName', 'ADA STORES')->assertJsonPath('payout.last4', '6789')->assertDontSee('0123456789');
        $this->assertSame('ACCT_new', DB::table('store_sites')->value('paystack_subaccount'));
    }

    public function test_a_draft_store_takes_no_orders(): void
    {
        $shop = $this->selling(5);
        $this->asUser($shop->owner)->postJson('/api/store/unpublish')->assertOk();
        $this->post("/s/{$shop->slug}/cart", ['product' => $shop->product->id])->assertNotFound();
        $this->checkout($shop, 1)->assertNotFound();
    }
}
