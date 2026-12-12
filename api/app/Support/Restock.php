<?php

namespace App\Support;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Works out what to reorder from the stock log alone. Demand is what left the shelves (sales, orders, invoices,
 * staff withdrawals) minus what came back (cancelled orders, voided invoices). Stock counts and imports are ignored.
 */
class Restock
{
    public const TZ = 'Africa/Lagos';

    /** Below this many days of history a product's rate is a guess, and the row says so. */
    private const MIN_HISTORY = 14;

    /**
     * @return array{summary: array<string, mixed>, items: list<array<string, mixed>>}
     */
    public static function advise(string $businessId, int $lead = 7, int $cover = 30, int $window = 30): array
    {
        $now = now(self::TZ);
        $since = now()->subDays($window);
        $recentSince = now()->subDays(14);

        // A return only cancels a sale if that sale is inside the same period.
        $cameBack = fn (string $after) => "exists (select 1 from stock_transactions o where o.business_id = stock_transactions.business_id
            and o.product_id = stock_transactions.product_id and o.direction = 'OUT' and o.created_at >= {$after}
            and ((o.order_id is not null and o.order_id = stock_transactions.order_id)
              or (o.invoice_id is not null and o.invoice_id = stock_transactions.invoice_id)))";

        $moves = DB::table('stock_transactions')->where('business_id', $businessId)->where('created_at', '>=', $since)
            ->where('reason', 'not like', 'Reconciliation adjustment%')->groupBy('product_id')
            ->selectRaw("product_id,
                sum(case when direction = 'OUT' then quantity else 0 end) as out_qty,
                sum(case when direction = 'IN' and {$cameBack('?')} then quantity else 0 end) as back_qty,
                sum(case when direction = 'OUT' and created_at >= ? then quantity else 0 end) as recent_out,
                sum(case when direction = 'IN' and created_at >= ? and {$cameBack('?')} then quantity else 0 end) as recent_back,
                sum(case when direction = 'OUT' then 1 else 0 end) as events,
                max(case when direction = 'OUT' then created_at end) as last_out", [$since, $recentSince, $recentSince, $recentSince])
            ->get()->keyBy('product_id');

        $held = DB::table('inventory')->where('business_id', $businessId)->groupBy('product_id')
            ->selectRaw('product_id, sum(quantity) as on_hand')->pluck('on_hand', 'product_id');

        $products = DB::table('products')->where('business_id', $businessId)->whereNull('archived_at')
            ->get(['id', 'name', 'unit', 'category', 'cost_price', 'created_at']);

        $items = [];
        foreach ($products as $p) {
            $m = $moves[$p->id] ?? null;
            $onHand = (int) ($held[$p->id] ?? 0);
            $sold = max(0, (int) ($m->out_qty ?? 0) - (int) ($m->back_qty ?? 0));
            $recent = max(0, (int) ($m->recent_out ?? 0) - (int) ($m->recent_back ?? 0));
            $events = (int) ($m->events ?? 0);
            $age = $p->created_at ? max(1, (int) Carbon::parse($p->created_at)->diffInDays($now, true)) : $window;
            $observed = max(7, min($window, $age));

            $rate = $sold / $observed;                                   // units a day over the period
            $trend = null;
            if ($observed >= 28 && $sold >= 10) {
                $before = max(0.0, $sold - $recent) / ($observed - 14);
                $recentRate = $recent / 14;
                if ($recentRate >= $before * 1.3 && $recent >= 5) {
                    $trend = 'UP';
                    $rate = max($rate, $recentRate);                     // plan for the busier pace
                } elseif ($recentRate <= $before * 0.7 && $before > 0) {
                    $trend = 'DOWN';
                }
            }

            $cost = $p->cost_price !== null ? (int) $p->cost_price : null;
            $daysLeft = $rate > 0 ? (int) floor($onHand / $rate) : null;
            $need = $rate > 0 ? (int) ceil($rate * ($lead + $cover)) - $onHand : 0;
            $suggested = max(0, $need);

            $status = match (true) {
                $rate > 0 && $onHand === 0 => 'OUT',
                $rate > 0 && $daysLeft <= $lead => 'ORDER_NOW',
                $rate > 0 && $daysLeft <= $lead + 7 => 'ORDER_SOON',
                $rate == 0.0 && $onHand > 0 && $age >= $window => 'SLOW',
                $rate > 0 && $daysLeft > 120 && $onHand > 0 && $age >= 60 => 'TOO_MUCH',
                default => 'OK',
            };
            if (in_array($status, ['OK', 'SLOW', 'TOO_MUCH'], true) && $rate > 0) {
                $suggested = 0;
            }
            if ($onHand === 0 && $rate == 0.0) {
                continue; // nothing in stock and nothing sold lately: not worth a row
            }

            $items[] = [
                'id' => $p->id, 'name' => $p->name, 'unit' => $p->unit, 'category' => $p->category,
                'onHand' => $onHand, 'sold' => $sold, 'perWeek' => round($rate * 7, 1), 'daysLeft' => $daysLeft,
                'runsOutOn' => $daysLeft !== null ? $now->copy()->addDays($daysLeft)->toDateString() : null,
                'suggested' => $suggested, 'cost' => $cost, 'orderCost' => $cost !== null ? $suggested * $cost : null,
                'tiedUp' => $cost !== null ? $onHand * $cost : null,
                'status' => $status, 'trend' => $trend, 'lastSoldAt' => $m?->last_out ? Carbon::parse($m->last_out)->toIso8601String() : null,
                'lowConfidence' => $rate > 0 && ($age < self::MIN_HISTORY || $events < 3),
            ];
        }

        $rank = ['OUT' => 0, 'ORDER_NOW' => 1, 'ORDER_SOON' => 2, 'TOO_MUCH' => 3, 'SLOW' => 4, 'OK' => 5];
        usort($items, fn ($a, $b) => [$rank[$a['status']], $a['daysLeft'] ?? 9999, $a['name']] <=> [$rank[$b['status']], $b['daysLeft'] ?? 9999, $b['name']]);

        $sum = fn (array $rows, string $key) => array_sum(array_map(fn ($r) => (int) ($r[$key] ?? 0), $rows));
        $stuck = array_values(array_filter($items, fn ($r) => in_array($r['status'], ['SLOW', 'TOO_MUCH'], true)));
        $urgent = array_values(array_filter($items, fn ($r) => in_array($r['status'], ['OUT', 'ORDER_NOW'], true)));
        $toOrder = array_values(array_filter($items, fn ($r) => $r['suggested'] > 0));

        return [
            'summary' => [
                'windowDays' => $window, 'leadDays' => $lead, 'coverDays' => $cover,
                'tiedUp' => $sum($items, 'tiedUp'), 'withoutCost' => count(array_filter($items, fn ($r) => $r['onHand'] > 0 && $r['cost'] === null)),
                'stuckTiedUp' => $sum($stuck, 'tiedUp'), 'stuckCount' => count($stuck),
                'urgentCount' => count($urgent), 'toOrderCount' => count($toOrder), 'orderCost' => $sum($toOrder, 'orderCost'),
            ],
            'items' => $items,
        ];
    }
}
