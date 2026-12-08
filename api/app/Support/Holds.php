<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Units promised to orders but not yet deducted from stock: unpaid orders
 * inside their holding time, and paid orders still waiting for stock. Holds
 * lapse by themselves, so nothing has to run on a timer.
 */
class Holds
{
    /**
     * $ignoreShort leaves out orders that are themselves waiting for stock, so
     * two of them can't block each other over a restocked unit.
     *
     * @return array<string, int> product ID to held units
     */
    public static function quantities(string $businessId, array $productIds, ?string $exceptOrderId = null, bool $ignoreShort = false): array
    {
        return DB::table('order_items as i')
            ->join('orders as o', fn ($j) => $j->on('o.id', '=', 'i.order_id')->on('o.business_id', '=', 'i.business_id'))
            ->where('i.business_id', $businessId)->whereIn('i.product_id', $productIds)
            ->where('i.taken', false)->where('i.made_to_order', false)->whereNull('o.cancelled_at')
            ->where(fn ($q) => $q->where('o.payment_status', 'PAID')->orWhere('o.reserved_until', '>', now()))
            ->when($ignoreShort, fn ($q) => $q->where('o.stock_issue', false))
            ->when($exceptOrderId, fn ($q) => $q->where('o.id', '!=', $exceptOrderId))
            ->groupBy('i.product_id')->selectRaw('i.product_id, SUM(i.quantity) AS units')
            ->pluck('units', 'product_id')->map(fn ($n) => (int) $n)->all();
    }

    /** Physical units across every location of the current business. */
    public static function physical(array $productIds): array
    {
        return DB::table('inventory')->where('business_id', app(CurrentBusiness::class)->id())->whereIn('product_id', $productIds)
            ->groupBy('product_id')->selectRaw('product_id, SUM(quantity) AS units')
            ->pluck('units', 'product_id')->map(fn ($n) => (int) $n)->all();
    }
}
