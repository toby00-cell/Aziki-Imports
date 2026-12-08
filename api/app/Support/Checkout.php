<?php

namespace App\Support;

use App\Models\DeliveryArea;
use App\Models\Listing;
use App\Models\Notification;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StoreSite;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Turns a bag into an order and holds its stock. */
class Checkout
{
    public const ONLINE_HOLD_MINUTES = 30;

    public const DELIVERY_HOLD_HOURS = 48;

    private const MAX_OPEN_PER_PHONE = 3;

    /**
     * Prices, names and availability are all read here, under a lock on each
     * product, so two shoppers can't both get the last one.
     *
     * @param  array<string, int>  $bag
     */
    public static function place(StoreSite $site, array $bag, array $details): Order
    {
        return app(CurrentBusiness::class)->runFor($site->business_id, fn () => DB::transaction(function () use ($site, $bag, $details) {
            // Locks come before any other read, so everything read afterwards is current.
            ksort($bag, SORT_STRING);
            $products = [];
            foreach (array_keys($bag) as $id) {
                $products[$id] = Product::whereKey((string) $id)->lockForUpdate()->first();
            }

            // One checkout at a time per shop, so the per-phone limit can't be raced.
            StoreSite::whereKey($site->id)->lockForUpdate()->first();

            if ($existing = Order::where('client_key', $details['client_key'])->first()) {
                return $existing;
            }
            self::limitOpenOrders($details['phone']);

            $listings = Listing::whereIn('id', collect($products)->pluck('listing_id')->filter()->all())->get()->keyBy('id');
            $ids = array_map('strval', array_keys($bag));
            $physical = Holds::physical($ids);
            $held = Holds::quantities($site->business_id, $ids);
            $lines = [];
            $problems = [];
            foreach ($bag as $id => $quantity) {
                $product = $products[$id];
                $listing = $product ? $listings->get($product->listing_id) : null;
                if (! $listing || ! $listing->visible || ! $product->published || $product->archived_at) {
                    $problems[] = 'An item in your bag is no longer on sale.';

                    continue;
                }
                $madeToOrder = $listing->fulfilment === 'MADE_TO_ORDER';
                $free = max(0, ($physical[$id] ?? 0) - ($held[$id] ?? 0));
                if (! $madeToOrder && $free < $quantity) {
                    $problems[] = $free === 0 ? "{$product->name} just sold out." : "Only {$free} of {$product->name} left.";

                    continue;
                }
                $options = collect([$product->colour, $product->size])->filter()->implode(', ');
                $lines[] = ['product_id' => $product->id, 'quantity' => $quantity, 'price' => (int) $product->price,
                    'name' => Str::limit($listing->name.($options ? " ({$options})" : ''), 190), 'made_to_order' => $madeToOrder];
            }
            if ($problems || ! $lines) {
                throw new CheckoutProblem(implode(' ', array_unique($problems)) ?: 'Your bag is empty.');
            }

            $area = null;
            if ($details['delivery_area_id'] !== null) {
                $area = DeliveryArea::find($details['delivery_area_id']);
                if (! $area) {
                    throw new CheckoutProblem('Choose a delivery area again.');
                }
            } elseif (! $site->pickup_enabled) {
                throw new CheckoutProblem('Choose a delivery area.');
            }

            $subtotal = array_sum(array_map(fn ($l) => $l['price'] * $l['quantity'], $lines));
            $fee = $area ? (int) $area->fee : 0;
            $online = $details['payment_method'] === 'ONLINE';
            if ($online && $subtotal + $fee < 10000) {
                throw new CheckoutProblem('Online payment starts from ₦100.');
            }

            $order = Order::create([
                'number' => Str::upper(Str::random(8)), 'token' => Str::random(40), 'client_key' => $details['client_key'],
                'customer_name' => $details['name'], 'phone' => $details['phone'], 'email' => $details['email'],
                'address' => $area ? $details['address'] : null, 'note' => $details['note'],
                'payment_method' => $details['payment_method'], 'delivery_type' => $area ? 'DELIVERY' : 'PICKUP',
                'delivery_area' => $area?->name, 'subtotal' => $subtotal, 'delivery_fee' => $fee, 'total' => $subtotal + $fee,
                'payment_status' => 'PENDING', 'fulfillment_status' => 'NEW', 'stock_issue' => false,
                'reserved_until' => $online ? now()->addMinutes(self::ONLINE_HOLD_MINUTES) : now()->addHours(self::DELIVERY_HOLD_HOURS),
            ]);
            foreach ($lines as $line) {
                OrderItem::create($line + ['order_id' => $order->id, 'taken' => false]);
            }
            if (! $online) {
                Notification::create(['type' => 'ORDER', 'message' => "New pay-on-delivery order {$order->number} from {$order->customer_name}: "
                    .Money::format($order->total).'. Accept it within '.self::DELIVERY_HOLD_HOURS.' hours.']);
            }

            return $order;
        }, 3));
    }

    /** Stops one person tying up a shop's stock with orders they never pay for. */
    private static function limitOpenOrders(string $phone): void
    {
        $open = Order::where('phone', $phone)->where('payment_status', '!=', 'PAID')->whereNull('cancelled_at')
            ->where('fulfillment_status', 'NEW')->where('reserved_until', '>', now())->count();
        if ($open >= self::MAX_OPEN_PER_PHONE) {
            throw new CheckoutProblem('You already have orders waiting. Finish or wait for those before placing another.');
        }
    }
}
