<?php

namespace App\Support;

use App\Models\Business;
use App\Models\Notification;
use App\Models\Order;
use App\Models\OrderPayment;
use App\Models\StoreSite;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class Payments
{
    /** Opens a Paystack payment for an order and returns the page to send the shopper to. */
    public static function start(StoreSite $site, Order $order): string
    {
        $reference = 'SW-'.Str::lower((string) Str::ulid());
        app(CurrentBusiness::class)->runFor($site->business_id,
            fn () => OrderPayment::create(['order_id' => $order->id, 'reference' => $reference]));

        return app(Paystack::class)->initialize($order->total, $order->email, $reference,
            route('store.paid', $site->slug), $site->paystack_subaccount,
            route('store.order', [$site->slug, $order->token]));
    }

    /** Checks an unpaid order's latest payment attempts with Paystack, and returns it as it now stands. */
    public static function settle(Order $order): Order
    {
        if ($order->isPaid()) {
            return $order;
        }
        $references = OrderPayment::withoutGlobalScope('business')->where('order_id', $order->id)
            ->whereNull('paid_at')->orderByDesc('id')->limit(5)->pluck('reference');
        foreach ($references as $reference) {
            try {
                $order = self::confirm($reference) ?? $order;
            } catch (PaystackFailure $e) {
                report($e); // an attempt that never reached Paystack can't be verified
            }
            if ($order->isPaid()) {
                break;
            }
        }

        return $order;
    }

    /**
     * Asks Paystack what really happened to a payment, and records it. Safe to
     * call any number of times: the shopper's return and Paystack's webhook both
     * arrive here, in either order.
     */
    public static function confirm(string $reference): ?Order
    {
        $attempt = OrderPayment::withoutGlobalScope('business')->where('reference', $reference)->first();
        if (! $attempt) {
            return null;
        }
        $order = Order::withoutGlobalScope('business')->findOrFail($attempt->order_id);
        if ($attempt->paid_at) {
            return $order;
        }

        $data = app(Paystack::class)->verify($reference);
        if (($data['status'] ?? null) !== 'success') {
            return $order;
        }
        $currency = Business::findOrFail($attempt->business_id)->currency;
        $paid = (int) ($data['amount'] ?? 0);
        if (($data['currency'] ?? null) !== $currency || $paid < $order->total
            || (isset($data['requested_amount']) && (int) $data['requested_amount'] !== $order->total)) {
            Log::warning('Payment does not match its order', ['reference' => $reference, 'order' => $order->id]);

            return $order;
        }

        return app(CurrentBusiness::class)->runFor($attempt->business_id,
            fn () => OrderStock::locked($order->id, fn (Order $locked, $items) => self::record($locked, $items, $attempt->id)));
    }

    private static function record(Order $order, $items, string $attemptId): Order
    {
        $attempt = OrderPayment::whereKey($attemptId)->lockForUpdate()->firstOrFail();
        if ($attempt->paid_at) {
            return $order;
        }
        $attempt->update(['paid_at' => now()]);
        $amount = Money::format($order->total);

        if ($order->isPaid()) {
            Notification::create(['type' => 'ORDER', 'message' => "Order {$order->number} was paid twice ({$amount}). Arrange a refund. Reference {$attempt->reference}."]);

            return $order;
        }

        $holdStands = $order->holdsStock();
        $order->fill(['payment_status' => 'PAID', 'paid_at' => now(), 'paystack_ref' => $attempt->reference]);
        if ($order->cancelled_at) {
            $order->save();
            Notification::create(['type' => 'ORDER', 'message' => "Cancelled order {$order->number} was paid ({$amount}). Arrange a refund."]);

            return $order;
        }
        if ($order->fulfillment_status === 'NEW') {
            $order->fulfillment_status = 'PAID';
        }
        $order->save(); // saved first, so the order counts as holding its stock
        $order->update(['stock_issue' => ! OrderStock::take($order, $items, $holdStands)]);
        Monitor::order("Online order {$order->number} paid by {$order->customer_name}: {$amount}", null, false, $order->total, $order->id);
        Notification::create(['type' => 'ORDER', 'message' => "Paid order {$order->number} from {$order->customer_name}: {$amount}."
            .($order->stock_issue ? ' Not enough stock for all of it: contact the buyer.' : '')]);

        return $order;
    }
}
