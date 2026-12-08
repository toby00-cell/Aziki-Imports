<?php

namespace App\Support;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StockTransaction;
use Illuminate\Support\Facades\DB;

/**
 * Moves stock for orders. Every change to an order runs through locked(), which
 * locks the products first and the order second, the same order as the rest of
 * the stock code.
 */
class OrderStock
{
    /** @param \Closure(Order, \Illuminate\Support\Collection): mixed $work */
    public static function locked(string $orderId, \Closure $work): mixed
    {
        // An order's lines never change, so they can be read before locking.
        $productIds = OrderItem::where('order_id', $orderId)->pluck('product_id')->sort()->values();

        return DB::transaction(function () use ($orderId, $productIds, $work) {
            $productIds->each(fn ($id) => Stock::lockProduct($id));
            $order = Order::whereKey($orderId)->lockForUpdate()->firstOrFail();

            return $work($order, OrderItem::where('order_id', $order->id)->orderBy('product_id')->get());
        }, 3);
    }

    /**
     * Deducts each line not yet deducted, if the units are there. An order whose
     * hold still stands comes first; one whose hold lapsed may only use units
     * nobody else is holding. Returns false if any line could not be filled.
     */
    public static function take(Order $order, $items, bool $holdStands): bool
    {
        $pending = $items->filter(fn (OrderItem $i) => ! $i->taken && ! $i->made_to_order);
        $ids = $pending->pluck('product_id')->all();
        $physical = Holds::physical($ids);
        $others = $holdStands ? [] : Holds::quantities($order->business_id, $ids, $order->id, (bool) $order->stock_issue);
        $complete = true;

        foreach ($pending as $item) {
            if (($physical[$item->product_id] ?? 0) - ($others[$item->product_id] ?? 0) < $item->quantity) {
                $complete = false;

                continue;
            }
            self::deduct($order, $item);
        }

        return $complete;
    }

    private static function deduct(Order $order, OrderItem $item): void
    {
        $product = Product::findOrFail($item->product_id);
        $rows = DB::table('inventory')->where('business_id', $order->business_id)->where('product_id', $item->product_id)
            ->where('quantity', '>', 0)->orderByDesc('quantity')->orderBy('warehouse_id')->get();
        $left = $item->quantity;
        foreach ($rows as $row) {
            if ($left === 0) {
                break;
            }
            $units = min($left, (int) $row->quantity);
            Stock::take($row->warehouse_id, $item->product_id, $units);
            $transaction = StockTransaction::create([
                'warehouse_id' => $row->warehouse_id, 'product_id' => $item->product_id, 'direction' => 'OUT', 'quantity' => $units,
                'reason' => "Online order {$order->number}", 'source' => 'ONLINE_ORDER', 'order_id' => $order->id,
            ]);
            Stock::checkAlerts($product, $row->warehouse_id, $transaction);
            $left -= $units;
        }
        abort_if($left > 0, 409, 'Stock changed while the order was being filled. Try again.');
        $item->update(['taken' => true]);
    }

    /** Puts a cancelled order's units back where they came from, and logs it. */
    public static function giveBack(Order $order, $items, ?string $userId): void
    {
        if (! $items->contains(fn (OrderItem $i) => $i->taken)) {
            return;
        }
        foreach (StockTransaction::where('order_id', $order->id)->where('direction', 'OUT')->orderBy('product_id')->get() as $out) {
            Stock::add($out->warehouse_id, $out->product_id, (int) $out->quantity);
            StockTransaction::create([
                'warehouse_id' => $out->warehouse_id, 'product_id' => $out->product_id, 'direction' => 'IN', 'quantity' => $out->quantity,
                'reason' => "Cancelled order {$order->number}", 'source' => 'ONLINE_ORDER', 'order_id' => $order->id,
                'recorded_by_id' => $userId,
            ]);
        }
        $items->each(fn (OrderItem $i) => $i->update(['taken' => false]));
    }
}
