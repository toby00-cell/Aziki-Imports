<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Models\Notification;
use App\Models\StockTransaction;
use App\Models\Subscription;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\OrderFixtures;
use Tests\TestCase;

class InvoiceTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    private array $verify = [];

    protected function setUp(): void
    {
        parent::setUp();
        config(['stockwise.paystack_secret' => 'sk_test_x']);
        $this->verify = [];
        Http::fake([
            'api.paystack.co/transaction/initialize' => Http::response(['status' => true, 'data' => ['authorization_url' => 'https://checkout.paystack.com/inv']]),
            'api.paystack.co/transaction/verify/*' => fn () => Http::response(['status' => true, 'data' => $this->verify]),
        ]);
    }

    private function line(object $shop, int $quantity = 2, int $price = 5000): array
    {
        return ['productId' => $shop->product->id, 'quantity' => $quantity, 'unitPrice' => $price];
    }

    private function make(object $shop, array $extra = [], int $status = 201)
    {
        return $this->asUser($shop->owner)->postJson('/api/invoices', $extra + ['customerName' => 'Chidi Stores', 'lines' => [$this->line($shop)]])->assertStatus($status);
    }

    private function sent(object $shop, array $extra = []): array
    {
        return $this->make($shop, $extra + ['send' => true])->json();
    }

    private function notes(): array
    {
        return Notification::withoutGlobalScope('business')->where('type', 'INVOICE')->pluck('message')->all();
    }

    public function test_a_counter_sale_is_sent_stocked_out_and_paid_in_one_go(): void
    {
        $shop = $this->shop();
        $invoice = $this->make($shop, ['send' => true, 'stockOut' => true, 'warehouseId' => $shop->warehouse->id, 'payment' => ['method' => 'CASH']])->json();

        $this->assertSame(['INV-0001', 'PAID', 10000, 0], [$invoice['number'], $invoice['state'], $invoice['total'], $invoice['balance']]);
        $this->assertSame(8, $this->units($shop));
        $out = StockTransaction::withoutGlobalScope('business')->where('invoice_id', $invoice['id'])->firstOrFail();
        $this->assertSame(['OUT', 2, 'Invoice INV-0001'], [$out->direction, (int) $out->quantity, $out->reason]);
        $this->assertCount(1, $invoice['payments']);
    }

    public function test_numbers_skip_drafts_and_count_up(): void
    {
        $shop = $this->shop();
        $draft = $this->make($shop)->json();
        $this->assertNull($draft['number']);
        $this->assertSame('INV-0001', $this->sent($shop)['number']);
        $this->assertSame('INV-0002', $this->asUser($shop->owner)->postJson("/api/invoices/{$draft['id']}/send")->assertOk()->json('number'));
        $this->asUser($shop->owner)->postJson("/api/invoices/{$draft['id']}/send")->assertStatus(409);
    }

    public function test_discount_and_vat_are_worked_out_on_the_server(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->putJson('/api/invoice-settings', ['vatRateBp' => 750, 'prefix' => 'AB'])->assertOk();
        $invoice = $this->make($shop, ['discount' => 1000, 'vat' => true])->json();
        $this->assertSame([10000, 1000, 675, 9675], [$invoice['subtotal'], $invoice['discount'], $invoice['vatAmount'], $invoice['total']]);
        $this->assertSame('AB-0001', $this->asUser($shop->owner)->postJson("/api/invoices/{$invoice['id']}/send")->json('number'));
        $this->make($shop, ['discount' => 10001], 422);
    }

    public function test_part_payments_move_it_to_paid_and_a_mistake_can_be_taken_back(): void
    {
        $shop = $this->shop();
        $id = $this->sent($shop, ['dueDate' => now()->addDays(5)->toDateString()])['id'];
        $owner = fn () => $this->asUser($shop->owner);

        $this->assertSame('SENT', $owner()->getJson("/api/invoices/$id")->json('state'));
        $owner()->postJson("/api/invoices/$id/payments", ['amount' => 3000, 'method' => 'TRANSFER'])->assertOk()
            ->assertJsonPath('state', 'PART_PAID')->assertJsonPath('balance', 7000);
        $owner()->postJson("/api/invoices/$id/payments", ['amount' => 7001, 'method' => 'CASH'])->assertStatus(422);
        $paid = $owner()->postJson("/api/invoices/$id/payments", ['amount' => 7000, 'method' => 'CASH'])->assertOk()->assertJsonPath('state', 'PAID')->json();
        $this->assertNotNull($paid['paidAt']);
        $owner()->postJson("/api/invoices/$id/payments", ['amount' => 1, 'method' => 'CASH'])->assertStatus(422);

        $owner()->deleteJson("/api/invoices/$id/payments/{$paid['payments'][1]['id']}")->assertOk()
            ->assertJsonPath('state', 'PART_PAID')->assertJsonPath('balance', 7000)->assertJsonPath('paidAt', null);
        $this->assertSame('REMOVED', InvoicePayment::withoutGlobalScope('business')->find($paid['payments'][1]['id'])->status); // kept, not erased
    }

    public function test_overdue_and_the_totals_on_the_list(): void
    {
        $shop = $this->shop();
        $late = $this->sent($shop, ['dueDate' => now()->subDays(3)->toDateString()]);
        $this->asUser($shop->owner)->postJson("/api/invoices/{$late['id']}/payments", ['amount' => 2000, 'method' => 'CASH'])->assertOk();
        $this->sent($shop, ['dueDate' => now()->addDays(3)->toDateString()]);
        $this->make($shop); // a draft

        $list = $this->asUser($shop->owner)->getJson('/api/invoices')->assertOk();
        $list->assertJsonPath('summary.owed', 18000)->assertJsonPath('summary.overdue', 8000)->assertJsonPath('summary.overdueCount', 1)
            ->assertJsonPath('summary.paidThisMonth', 2000)->assertJsonPath('summary.drafts', 1);
        $this->assertSame($late['id'], $this->asUser($shop->owner)->getJson('/api/invoices?state=OVERDUE')->json('invoices.0.id'));
        $this->assertCount(1, $this->asUser($shop->owner)->getJson('/api/invoices?state=DRAFT')->json('invoices'));
        $this->assertCount(1, $this->asUser($shop->owner)->getJson('/api/invoices?state=UNPAID')->json('invoices'));
        $this->assertCount(1, $this->asUser($shop->owner)->getJson('/api/invoices?q=chidi&state=OVERDUE')->json('invoices'));
        $this->assertCount(0, $this->asUser($shop->owner)->getJson('/api/invoices?q=nobody')->json('invoices'));
    }

    public function test_it_will_not_sell_stock_that_is_not_there_and_leaves_nothing_behind(): void
    {
        $shop = $this->shop(units: 10);
        $this->make($shop, ['send' => true, 'stockOut' => true, 'warehouseId' => $shop->warehouse->id, 'lines' => [$this->line($shop, 11)]], 409);
        $this->assertSame(0, Invoice::withoutGlobalScope('business')->count());
        $this->assertSame(10, $this->units($shop));
        // Stock needs somewhere to come from.
        $this->make($shop, ['stockOut' => true], 422);
    }

    public function test_units_held_for_online_orders_cannot_be_invoiced_away(): void
    {
        $shop = $this->selling(5);
        $this->checkout($shop, 4)->assertRedirect(); // pay on delivery: four units held
        $this->make($shop, ['send' => true, 'stockOut' => true, 'warehouseId' => $shop->warehouse->id, 'lines' => [$this->line($shop, 2)]], 409);
        $this->make($shop, ['send' => true, 'stockOut' => true, 'warehouseId' => $shop->warehouse->id, 'lines' => [$this->line($shop, 1)]]);
        $this->assertSame(4, $this->units($shop));
    }

    public function test_voiding_puts_the_stock_back_and_flags_money_already_paid(): void
    {
        $shop = $this->shop();
        $id = $this->sent($shop, ['stockOut' => true, 'warehouseId' => $shop->warehouse->id])['id'];
        $this->assertSame(8, $this->units($shop));
        $this->asUser($shop->owner)->postJson("/api/invoices/$id/payments", ['amount' => 4000, 'method' => 'CASH'])->assertOk();

        $this->asUser($shop->owner)->postJson("/api/invoices/$id/void", [])->assertStatus(422);
        $this->asUser($shop->owner)->postJson("/api/invoices/$id/void", ['reason' => 'Customer cancelled'])->assertOk()->assertJsonPath('state', 'VOID');
        $this->assertSame(10, $this->units($shop));
        $this->assertSame(['OUT', 'IN'], StockTransaction::withoutGlobalScope('business')->where('invoice_id', $id)->orderBy('id')->pluck('direction')->all());
        $this->assertCount(1, $this->notes());
        $this->asUser($shop->owner)->postJson("/api/invoices/$id/void", ['reason' => 'again'])->assertStatus(409);
        $this->asUser($shop->owner)->postJson("/api/invoices/$id/payments", ['amount' => 100, 'method' => 'CASH'])->assertStatus(409);
        $this->assertSame(10, $this->units($shop));
    }

    public function test_only_drafts_can_be_rewritten_or_deleted(): void
    {
        $shop = $this->shop();
        $owner = fn () => $this->asUser($shop->owner);
        $draft = $this->make($shop)->json();
        $owner()->putJson("/api/invoices/{$draft['id']}", ['customerName' => 'New name', 'lines' => [$this->line($shop, 1, 7000)]])->assertOk()
            ->assertJsonPath('total', 7000)->assertJsonPath('customerName', 'New name')->assertJsonCount(1, 'items');
        $owner()->deleteJson("/api/invoices/{$draft['id']}")->assertOk();
        $this->assertSame(0, Invoice::withoutGlobalScope('business')->count());

        $id = $this->sent($shop)['id'];
        $owner()->putJson("/api/invoices/$id", ['note' => 'Thanks', 'dueDate' => '2027-01-31', 'lines' => [$this->line($shop, 9, 1)]])->assertOk()
            ->assertJsonPath('total', 10000)->assertJsonPath('note', 'Thanks')->assertJsonPath('dueDate', '2027-01-31');
        $owner()->deleteJson("/api/invoices/$id")->assertStatus(409);
    }

    public function test_access_and_the_plan(): void
    {
        $shop = $this->shop();
        $other = $this->shop('Bola');
        $id = $this->sent($shop)['id'];

        $this->asUser($shop->staff)->getJson('/api/invoices')->assertForbidden();
        $this->asUser($other->owner)->getJson("/api/invoices/$id")->assertNotFound();
        $this->asUser($other->owner)->postJson("/api/invoices/$id/payments", ['amount' => 1, 'method' => 'CASH'])->assertNotFound();

        Subscription::where('business_id', $shop->business->id)->update(['plan' => 'FREE', 'status' => 'EXPIRED']);
        $this->asUser($shop->owner)->postJson('/api/invoices', ['customerName' => 'x', 'lines' => [$this->line($shop)]])->assertStatus(402)->assertJson(['upgrade' => true]);
        $this->asUser($shop->owner)->getJson('/api/invoices')->assertOk(); // still viewable
        $this->get($this->asUser($shop->owner)->getJson("/api/invoices/$id")->json('url'))->assertOk(); // and the customer's link still works
    }

    public function test_customers_and_what_they_owe(): void
    {
        $shop = $this->shop();
        $owner = fn () => $this->asUser($shop->owner);
        $customer = $owner()->postJson('/api/customers', ['name' => 'Chidi Stores', 'phone' => '08012345678', 'email' => 'c@example.com'])->assertCreated()->json();
        $owner()->postJson('/api/customers', ['name' => 'Bad', 'email' => 'nope'])->assertStatus(422);

        $id = $this->sent($shop, ['customerId' => $customer['id'], 'customerName' => null])['id'];
        $owner()->getJson('/api/customers')->assertOk()->assertJsonPath('0.owes', 10000);
        $owner()->getJson("/api/invoices/$id")->assertJsonPath('customerName', 'Chidi Stores')->assertJsonPath('customerEmail', 'c@example.com');

        $owner()->deleteJson("/api/customers/{$customer['id']}")->assertOk();
        $this->assertSame(0, Customer::withoutGlobalScope('business')->count());
        $owner()->getJson("/api/invoices/$id")->assertJsonPath('customerName', 'Chidi Stores')->assertJsonPath('customerId', null); // the invoice keeps what it was sent with
    }

    public function test_settings_are_checked(): void
    {
        $shop = $this->shop();
        $owner = fn () => $this->asUser($shop->owner);
        $owner()->putJson('/api/invoice-settings', ['accountNumber' => '12345'])->assertStatus(422);
        $owner()->putJson('/api/invoice-settings', ['prefix' => 'bad prefix'])->assertStatus(422);
        $owner()->putJson('/api/invoice-settings', ['bankName' => 'GTBank', 'accountName' => 'Ada Stores', 'accountNumber' => '0123456789', 'businessName' => 'Ada Wholesale'])
            ->assertOk()->assertJsonPath('accountNumber', '0123456789');
    }

    public function test_the_customer_sees_the_invoice_by_its_link_only(): void
    {
        $shop = $this->shop();
        $this->asUser($shop->owner)->putJson('/api/invoice-settings', ['bankName' => 'GTBank', 'accountName' => 'Ada Stores', 'accountNumber' => '0123456789', 'businessName' => 'Ada Wholesale'])->assertOk();
        $draft = $this->make($shop)->json();
        $sent = $this->sent($shop);
        $token = Invoice::withoutGlobalScope('business')->find($sent['id'])->token;

        $this->get("/i/$token")->assertOk()->assertSee('Invoice INV-0001')->assertSee('Ada Wholesale')->assertSee('0123456789')->assertSee('₦100')
            ->assertHeader('X-Robots-Tag', 'noindex');
        $this->assertStringContainsString("script-src 'sha256-", $this->get("/i/$token")->headers->get('Content-Security-Policy'));
        $this->get('/i/'.Invoice::withoutGlobalScope('business')->find($draft['id'])->token)->assertNotFound(); // a draft has no public page
        $this->get('/i/'.str_repeat('a', 40))->assertNotFound();
        $this->get('/i/short')->assertNotFound();
    }

    public function test_paying_online_is_confirmed_with_paystack_before_it_counts(): void
    {
        $shop = $this->selling(5);
        $id = $this->sent($shop, ['customerEmail' => 'buyer@example.com'])['id'];
        $token = Invoice::withoutGlobalScope('business')->find($id)->token;

        $this->post("/i/$token/pay")->assertRedirect('https://checkout.paystack.com/inv');
        $attempt = InvoicePayment::withoutGlobalScope('business')->firstOrFail();
        $this->assertSame(['PENDING', 'ONLINE', 10000], [$attempt->status, $attempt->method, $attempt->amount]);
        $this->assertStringStartsWith('SI-', $attempt->reference);
        Http::assertSent(fn ($r) => str_contains($r->url(), 'initialize') && $r['subaccount'] === 'ACCT_test' && $r['amount'] === 10000);

        // The browser coming back proves nothing until Paystack says so.
        $this->verify = ['status' => 'success', 'currency' => 'NGN', 'amount' => 50];
        $this->get("/i/$token/paid?reference={$attempt->reference}")->assertRedirect("/i/$token");
        $this->assertSame(0, Invoice::withoutGlobalScope('business')->find($id)->paid_total);

        $this->verify = ['status' => 'success', 'currency' => 'NGN', 'amount' => 10000];
        $this->get("/i/$token/paid?reference={$attempt->reference}")->assertRedirect("/i/$token");
        $this->assertSame([10000, 'PAID'], [Invoice::withoutGlobalScope('business')->find($id)->paid_total, InvoicePayment::withoutGlobalScope('business')->find($attempt->id)->status]);
        $this->get("/i/$token/paid?reference={$attempt->reference}"); // again: nothing doubles
        $this->assertSame(10000, Invoice::withoutGlobalScope('business')->find($id)->paid_total);
        $this->assertCount(1, $this->notes());
        $this->get("/i/$token")->assertSee('Fully paid');
        $this->post("/i/$token/pay")->assertRedirect("/i/$token?notice=payment"); // nothing left to pay
    }

    public function test_the_webhook_can_confirm_an_invoice_payment_and_a_paid_twice_case_is_flagged(): void
    {
        $shop = $this->selling(5);
        $id = $this->sent($shop, ['customerEmail' => 'buyer@example.com'])['id'];
        $token = Invoice::withoutGlobalScope('business')->find($id)->token;
        $this->post("/i/$token/pay");
        $reference = InvoicePayment::withoutGlobalScope('business')->firstOrFail()->reference;

        // The customer pays by card, but the owner also records cash before Paystack's message arrives.
        $this->asUser($shop->owner)->postJson("/api/invoices/$id/payments", ['amount' => 10000, 'method' => 'CASH'])->assertOk();
        $this->verify = ['status' => 'success', 'currency' => 'NGN', 'amount' => 10000];
        $body = json_encode(['event' => 'charge.success', 'data' => ['id' => 9, 'reference' => $reference]]);
        $this->call('POST', '/api/paystack/webhook', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_PAYSTACK_SIGNATURE' => hash_hmac('sha512', $body, 'sk_test_x')], $body)->assertOk();

        $this->assertSame('PAID', InvoicePayment::withoutGlobalScope('business')->where('reference', $reference)->value('status'));
        $this->assertStringContainsString('Arrange a refund', $this->notes()[0]);
    }

    public function test_an_email_is_needed_to_pay_and_unpayable_invoices_say_so(): void
    {
        $shop = $this->selling(5);
        $token = Invoice::withoutGlobalScope('business')->find($this->sent($shop)['id'])->token;
        $this->post("/i/$token/pay")->assertRedirect("/i/$token?notice=payment"); // no email on the invoice, none given
        $this->post("/i/$token/pay", ['email' => 'buyer@example.com'])->assertRedirect('https://checkout.paystack.com/inv');
        // A browser sends its Origin with the form. Our own page passes; another site's does not.
        $this->post("/i/$token/pay", ['email' => 'buyer@example.com'], ['Origin' => rtrim((string) config('app.url'), '/')])->assertRedirect('https://checkout.paystack.com/inv');
        $this->post("/i/$token/pay", ['email' => 'buyer@example.com'], ['Origin' => 'https://evil.example'])->assertForbidden();

        DB::table('store_sites')->where('business_id', $shop->business->id)->update(['paystack_subaccount' => null]);
        config(['stockwise.paystack_secret' => 'live_key_x']);
        $this->get("/i/$token")->assertOk()->assertDontSee('online</button>', false);
    }
}
