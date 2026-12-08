<?php

namespace App\Support;

use App\Models\Business;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\InvoicePayment;
use App\Models\InvoiceSettings;
use App\Models\Notification;
use App\Models\Product;
use App\Models\StockTransaction;
use App\Models\StoreSite;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Everything that changes an invoice. Locks are always taken in the same order
 * as the rest of the stock code: products first, then the invoice, then its
 * settings (the number counter).
 */
class Invoices
{
    public static function settings(): InvoiceSettings
    {
        $existing = InvoiceSettings::first();
        if ($existing) {
            return $existing;
        }
        try {
            return InvoiceSettings::create([])->fresh();
        } catch (UniqueConstraintViolationException) {
            return InvoiceSettings::firstOrFail(); // someone else made it a moment ago
        }
    }

    /**
     * Turns the lines a person typed into stored lines and totals.
     *
     * @return array{items: array<int, array>, subtotal: int, discount: int, vat_rate_bp: int, vat_amount: int, total: int}
     */
    public static function figures(array $lines, int $discount, bool $vat): array
    {
        $products = Product::whereIn('id', collect($lines)->pluck('productId')->filter()->unique()->all())->get()->keyBy('id');
        $items = [];
        $subtotal = 0;
        foreach ($lines as $i => $line) {
            $product = ($line['productId'] ?? null) ? $products->get($line['productId']) : null;
            abort_if(($line['productId'] ?? null) && ! $product, 422, 'One of the products no longer exists.');
            $description = trim((string) ($line['description'] ?? '')) ?: $product?->name;
            abort_if(! $description, 422, 'Every line needs a description.');
            $total = $line['quantity'] * $line['unitPrice'];
            $items[] = ['product_id' => $product?->id, 'description' => Str::limit($description, 300, ''), 'quantity' => $line['quantity'],
                'unit_price' => $line['unitPrice'], 'total' => $total];
            $subtotal += $total;
        }
        abort_if($subtotal > 10_000_000_000_000, 422, 'That invoice is too large.');
        abort_if($discount > $subtotal, 422, 'The discount is more than the invoice.');
        $rate = $vat ? self::settings()->vat_rate_bp : 0;
        $taxable = $subtotal - $discount;
        $tax = intdiv($taxable * $rate + 5000, 10000);

        return ['items' => $items, 'subtotal' => $subtotal, 'discount' => $discount, 'vat_rate_bp' => $rate, 'vat_amount' => $tax, 'total' => $taxable + $tax];
    }

    /** Saves a draft: a new one, or all of an existing draft. Only drafts can be changed this way. */
    public static function saveDraft(?string $id, array $data, ?string $userId): Invoice
    {
        $customer = ($data['customerId'] ?? null) ? Customer::findOrFail($data['customerId']) : null;
        $name = $customer?->name ?? trim((string) ($data['customerName'] ?? '')) ?: 'Walk-in customer';
        if ($data['stockOut'] ?? false) {
            abort_unless(($data['warehouseId'] ?? null) && DB::table('warehouses')->where('business_id', app(CurrentBusiness::class)->id())
                ->where('id', $data['warehouseId'])->exists(), 422, 'Choose where the stock comes from.');
            abort_unless(collect($data['lines'])->contains(fn ($l) => ! empty($l['productId'])), 422, 'Pick at least one product from your stock, or turn stock off.');
        }

        return DB::transaction(function () use ($id, $data, $userId, $customer, $name) {
            // Products first, like everything that moves stock. The lines point at products, and writing them would
            // otherwise take a shared lock on each product that clashes with a sale of the same product.
            collect($data['lines'])->pluck('productId')->filter()->unique()->sort()->each(fn ($pid) => Stock::lockProduct($pid));
            $figures = self::figures($data['lines'], (int) ($data['discount'] ?? 0), (bool) ($data['vat'] ?? false));
            $columns = [
                'customer_id' => $customer?->id, 'customer_name' => Str::limit($name, 160, ''),
                'customer_phone' => $customer ? $customer->phone : ($data['customerPhone'] ?? null),
                'customer_email' => $customer ? $customer->email : ($data['customerEmail'] ?? null),
                'customer_address' => $customer ? $customer->address : ($data['customerAddress'] ?? null),
                'subtotal' => $figures['subtotal'], 'discount' => $figures['discount'], 'vat_rate_bp' => $figures['vat_rate_bp'],
                'vat_amount' => $figures['vat_amount'], 'total' => $figures['total'], 'due_date' => $data['dueDate'] ?? null,
                'note' => $data['note'] ?? null, 'stock_out' => (bool) ($data['stockOut'] ?? false),
                'warehouse_id' => ($data['stockOut'] ?? false) ? $data['warehouseId'] : null,
            ];
            if ($id) {
                $invoice = Invoice::whereKey($id)->lockForUpdate()->firstOrFail();
                abort_unless($invoice->status === 'DRAFT', 409, 'A sent invoice can no longer be changed. Void it and make a new one.');
                $invoice->update($columns);
                InvoiceItem::where('invoice_id', $invoice->id)->delete();
            } else {
                $invoice = Invoice::create($columns + ['token' => Str::random(40), 'status' => 'DRAFT', 'created_by_id' => $userId]);
            }
            foreach ($figures['items'] as $item) {
                InvoiceItem::create($item + ['invoice_id' => $invoice->id]);
            }

            return $invoice;
        });
    }

    /** Gives the invoice its number and, if asked, takes the stock out. */
    public static function send(string $id, ?string $userId): Invoice
    {
        $draft = Invoice::findOrFail($id);
        self::settings(); // the number counter must exist before it can be locked
        $productIds = $draft->stock_out ? self::stockProducts($id) : collect();

        return DB::transaction(function () use ($id, $userId, $productIds) {
            $locked = $productIds->mapWithKeys(fn ($pid) => [$pid => Stock::lockProduct($pid)]);
            $invoice = Invoice::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($invoice->status === 'DRAFT', 409, 'This invoice was already sent.');
            $items = InvoiceItem::where('invoice_id', $id)->orderBy('id')->get();
            abort_if($items->isEmpty() || $invoice->total <= 0, 422, 'Add at least one item with a price before sending.');
            abort_if($invoice->stock_out && self::stockProducts($id)->diff($productIds)->isNotEmpty(), 409, 'The invoice changed while it was being sent. Try again.');

            $settings = InvoiceSettings::lockForUpdate()->firstOrFail();
            $number = $settings->prefix.'-'.str_pad((string) $settings->next_number, 4, '0', STR_PAD_LEFT);
            $settings->update(['next_number' => $settings->next_number + 1]);
            $invoice->fill(['number' => $number, 'status' => 'SENT', 'sent_at' => now(),
                'due_date' => $invoice->due_date ?? now()->addDays($settings->due_days)->toDateString()])->save();

            if ($invoice->stock_out) {
                self::takeStock($invoice, $items, $locked, $userId);
            }

            return $invoice;
        }, 3);
    }

    private static function stockProducts(string $invoiceId): Collection
    {
        return InvoiceItem::where('invoice_id', $invoiceId)->whereNotNull('product_id')->pluck('product_id')->unique()->sort()->values();
    }

    private static function takeStock(Invoice $invoice, Collection $items, Collection $products, ?string $userId): void
    {
        $wanted = $items->whereNotNull('product_id')->groupBy('product_id')->map(fn ($rows) => (int) $rows->sum('quantity'));
        // Units promised to online orders can't be sold from under them.
        $held = Holds::quantities($invoice->business_id, $wanted->keys()->all());
        $physical = Holds::physical($wanted->keys()->all());

        foreach ($wanted->sortKeys() as $productId => $quantity) {
            $product = $products[$productId];
            abort_if(($physical[$productId] ?? 0) - ($held[$productId] ?? 0) < $quantity, 409, "Not enough {$product->name} in stock (some may be held for online orders).");
            Stock::take($invoice->warehouse_id, $productId, $quantity); // 409 if this location doesn't have enough
            $transaction = StockTransaction::create([
                'warehouse_id' => $invoice->warehouse_id, 'product_id' => $productId, 'direction' => 'OUT', 'quantity' => $quantity,
                'reason' => "Invoice {$invoice->number}", 'source' => 'MANUAL', 'invoice_id' => $invoice->id, 'recorded_by_id' => $userId,
            ]);
            Stock::checkAlerts($product, $invoice->warehouse_id, $transaction);
        }
    }

    /** Only the date and the note can change once an invoice is sent. */
    public static function adjust(string $id, array $changes): Invoice
    {
        return DB::transaction(function () use ($id, $changes) {
            $invoice = Invoice::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($invoice->status === 'SENT', 409, 'Only a sent invoice can have its due date or note changed.');
            $invoice->update($changes);

            return $invoice;
        });
    }

    public static function destroyDraft(string $id): void
    {
        DB::transaction(function () use ($id) {
            $invoice = Invoice::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($invoice->status === 'DRAFT', 409, 'Only a draft can be deleted. A sent invoice can be voided.');
            InvoiceItem::where('invoice_id', $id)->delete();
            $invoice->delete();
        });
    }

    /** Cancels a sent invoice and puts any stock it took back where it came from. */
    public static function void(string $id, string $reason, ?string $userId): Invoice
    {
        Invoice::findOrFail($id);
        $productIds = self::stockProducts($id); // a sent invoice's lines never change

        return DB::transaction(function () use ($id, $reason, $userId, $productIds) {
            $productIds->each(fn ($pid) => Stock::lockProduct($pid));
            $invoice = Invoice::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($invoice->status === 'SENT', 409, 'Only a sent invoice can be voided.');
            // Read after the locks, so a send that just finished is seen.
            $out = StockTransaction::where('invoice_id', $id)->where('direction', 'OUT')->orderBy('product_id')->get();

            foreach ($out as $row) {
                Stock::add($row->warehouse_id, $row->product_id, (int) $row->quantity);
                StockTransaction::create([
                    'warehouse_id' => $row->warehouse_id, 'product_id' => $row->product_id, 'direction' => 'IN', 'quantity' => $row->quantity,
                    'reason' => "Voided invoice {$invoice->number}", 'source' => 'MANUAL', 'invoice_id' => $invoice->id, 'recorded_by_id' => $userId,
                ]);
            }
            $invoice->update(['status' => 'VOID', 'voided_at' => now(), 'void_reason' => Str::limit($reason, 300, '')]);
            if ($invoice->paid_total > 0) {
                Notification::create(['type' => 'INVOICE', 'message' => "Invoice {$invoice->number} was voided after ".Money::format($invoice->paid_total).' was paid. Arrange the refund.']);
            }

            return $invoice;
        }, 3);
    }

    private static function recount(Invoice $invoice): void
    {
        $paid = (int) InvoicePayment::where('invoice_id', $invoice->id)->where('status', 'PAID')->sum('amount');
        $invoice->update(['paid_total' => $paid, 'paid_at' => $paid >= $invoice->total ? ($invoice->paid_at ?? now()) : null]);
    }

    /** A payment the owner received outside the app: cash, transfer, POS. */
    public static function addPayment(string $id, int $amount, string $method, ?string $paidOn, ?string $note, ?string $userId): Invoice
    {
        return DB::transaction(function () use ($id, $amount, $method, $paidOn, $note, $userId) {
            $invoice = Invoice::whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($invoice->status === 'SENT', 409, $invoice->status === 'VOID' ? 'This invoice was voided.' : 'Send the invoice first.');
            abort_if($amount > $invoice->balance(), 422, 'That is more than the '.Money::format($invoice->balance()).' still owed.');
            InvoicePayment::create(['invoice_id' => $invoice->id, 'amount' => $amount, 'method' => $method, 'status' => 'PAID',
                'paid_on' => $paidOn ?? now()->toDateString(), 'note' => $note, 'recorded_by_id' => $userId]);
            self::recount($invoice);

            return $invoice;
        });
    }

    /** Takes back a payment entered by mistake. The row stays, marked removed. Online payments can't be removed. */
    public static function removePayment(string $invoiceId, string $paymentId): Invoice
    {
        return DB::transaction(function () use ($invoiceId, $paymentId) {
            $invoice = Invoice::whereKey($invoiceId)->lockForUpdate()->firstOrFail();
            $payment = InvoicePayment::where('invoice_id', $invoiceId)->whereKey($paymentId)->lockForUpdate()->firstOrFail();
            abort_unless($invoice->status === 'SENT', 409, 'This invoice can no longer be changed.');
            abort_unless($payment->status === 'PAID' && $payment->method !== 'ONLINE', 409, 'Online payments can only be refunded through Paystack.');
            $payment->update(['status' => 'REMOVED']);
            self::recount($invoice);

            return $invoice;
        });
    }

    // ---- The customer's side: the public invoice page and Paystack ----

    public static function forToken(string $token): Invoice
    {
        return Invoice::withoutGlobalScope('business')->where('token', $token)->where('status', '!=', 'DRAFT')->firstOrFail();
    }

    public static function site(string $businessId): ?StoreSite
    {
        return StoreSite::withoutGlobalScope('business')->where('business_id', $businessId)->first();
    }

    public static function canPayOnline(Invoice $invoice): bool
    {
        $site = self::site($invoice->business_id);

        return $invoice->status === 'SENT' && $invoice->balance() > 0 && $site && Paystack::acceptsFor($site);
    }

    /** Opens a Paystack payment for what is still owed and returns the page to send the customer to. */
    public static function startOnline(Invoice $invoice, string $email): string
    {
        $site = self::site($invoice->business_id);
        abort_unless(self::canPayOnline($invoice), 409, 'This invoice cannot be paid online.');
        $invoice = self::settleOnline($invoice); // an earlier attempt may have gone through without us hearing
        abort_unless(self::canPayOnline($invoice), 409, 'This invoice cannot be paid online.');

        $reference = 'SI-'.Str::lower((string) Str::ulid());
        app(CurrentBusiness::class)->runFor($invoice->business_id, fn () => InvoicePayment::create(['invoice_id' => $invoice->id,
            'amount' => $invoice->balance(), 'method' => 'ONLINE', 'status' => 'PENDING', 'reference' => $reference]));

        return app(Paystack::class)->initialize($invoice->balance(), $email, $reference, route('invoice.paid', $invoice->token),
            $site->paystack_subaccount, route('invoice.show', $invoice->token));
    }

    /** Checks the latest unconfirmed online attempts with Paystack. */
    public static function settleOnline(Invoice $invoice, int $attempts = 5): Invoice
    {
        $references = InvoicePayment::withoutGlobalScope('business')->where('invoice_id', $invoice->id)->where('status', 'PENDING')
            ->where('created_at', '>', now()->subDays(2))->orderByDesc('id')->limit($attempts)->pluck('reference');
        foreach ($references as $reference) {
            try {
                self::confirmOnline($reference);
            } catch (PaystackFailure $e) {
                report($e);
            }
        }

        return Invoice::withoutGlobalScope('business')->findOrFail($invoice->id);
    }

    /** Asks Paystack what happened to an online payment and records it. Safe to repeat: the customer's return and the webhook both come here. */
    public static function confirmOnline(string $reference): ?Invoice
    {
        $attempt = InvoicePayment::withoutGlobalScope('business')->where('reference', $reference)->first();
        if (! $attempt) {
            return null;
        }
        $invoice = Invoice::withoutGlobalScope('business')->findOrFail($attempt->invoice_id);
        if ($attempt->status === 'PAID') {
            return $invoice;
        }

        $data = app(Paystack::class)->verify($reference);
        if (($data['status'] ?? null) !== 'success') {
            return $invoice;
        }
        $currency = Business::findOrFail($attempt->business_id)->currency;
        if (($data['currency'] ?? null) !== $currency || (int) ($data['amount'] ?? 0) < $attempt->amount
            || (isset($data['requested_amount']) && (int) $data['requested_amount'] !== $attempt->amount)) {
            Log::warning('Invoice payment does not match', ['reference' => $reference, 'invoice' => $invoice->id]);

            return $invoice;
        }

        return app(CurrentBusiness::class)->runFor($attempt->business_id, fn () => DB::transaction(function () use ($attempt) {
            $invoice = Invoice::whereKey($attempt->invoice_id)->lockForUpdate()->firstOrFail();
            $payment = InvoicePayment::whereKey($attempt->id)->lockForUpdate()->firstOrFail();
            if ($payment->status === 'PAID') {
                return $invoice;
            }
            $payment->update(['status' => 'PAID', 'paid_on' => now()->toDateString()]);
            $before = $invoice->paid_total;
            self::recount($invoice);
            $amount = Money::format($payment->amount);
            if ($invoice->status === 'VOID') {
                Notification::create(['type' => 'INVOICE', 'message' => "Voided invoice {$invoice->number} was paid online ({$amount}). Arrange a refund."]);
            } elseif ($before + $payment->amount > $invoice->total) {
                Notification::create(['type' => 'INVOICE', 'message' => "Invoice {$invoice->number} was paid more than once or after a cash payment ({$amount} online). Arrange a refund of the extra."]);
            } else {
                Notification::create(['type' => 'INVOICE', 'message' => "{$invoice->customer_name} paid {$amount} online on invoice {$invoice->number}."
                    .($invoice->balance() === 0 ? ' It is now fully paid.' : '')]);
            }

            return $invoice;
        }));
    }
}
