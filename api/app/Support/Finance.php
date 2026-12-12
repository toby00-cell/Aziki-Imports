<?php

namespace App\Support;

use App\Models\Bill;
use App\Models\Business;
use App\Models\MoneySettings;
use App\Models\Notification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Money in and out: the month's figures and a plain cash forecast.
 *
 * The forecast is deliberately simple and says what it assumes: cash the owner entered, plus invoices still owed
 * (each with a chance of being paid late or not at all), plus the pace of everyday sales, minus bills due, minus the
 * pace of everyday spending. A "cautious" line assumes slower customers and a quieter shop.
 */
class Finance
{
    public const TZ = 'Africa/Lagos';

    public const CATEGORIES = ['RENT', 'SALARIES', 'TRANSPORT', 'POWER', 'STOCK', 'MARKETING', 'TAX', 'SUPPLIES', 'OTHER'];

    public const HORIZON = 56;

    /** Chance an open invoice is paid, and when: [expected, cautious]. */
    private const ON_TIME = [0.9, 0.7];

    private const LATE = [0.6, 0.3];     // up to 30 days overdue

    private const VERY_LATE = [0.25, 0.0];

    public static function today(): Carbon
    {
        return Carbon::parse(now(self::TZ)->toDateString(), self::TZ);
    }

    public static function settings(): MoneySettings
    {
        $id = app(CurrentBusiness::class)->id();
        MoneySettings::withoutGlobalScope('business')->insertOrIgnore(['business_id' => $id, 'min_cash' => 0, 'created_at' => now(), 'updated_at' => now()]);

        return MoneySettings::findOrFail($id);
    }

    /** Start and end of a Lagos month as instants in the app's own timezone, for comparing with timestamps. */
    private static function span(string $month): array
    {
        $start = Carbon::parse($month.'-01', self::TZ)->startOfMonth();

        return [$start->copy()->setTimezone(config('app.timezone')), $start->copy()->addMonth()->setTimezone(config('app.timezone')), $start];
    }

    // ---- The month ------------------------------------------------------------------------------------

    /** @return array<string, mixed> */
    public static function summary(string $businessId, string $month): array
    {
        [$from, $to, $local] = self::span($month);
        $monthStart = $local->toDateString();
        $monthEnd = $local->copy()->addMonth()->toDateString();

        $invoices = fn () => DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->where('sent_at', '>=', $from)->where('sent_at', '<', $to);
        $orders = fn () => DB::table('orders')->where('business_id', $businessId)->whereNull('cancelled_at')
            ->where(fn ($q) => $q->whereNotNull('paid_at')->orWhere('fulfillment_status', 'COMPLETED'))->where('created_at', '>=', $from)->where('created_at', '<', $to);

        $invoiced = (int) $invoices()->selectRaw('coalesce(sum(cast(total as signed) - cast(vat_amount as signed)), 0) as t')->value('t');
        $ordered = (int) $orders()->sum('subtotal');

        $cost = function ($itemsTable, $parent, $parentKey, $query) use ($businessId) {
            $rows = DB::table($itemsTable.' as it')->joinSub($query->select($parent.'.id'), 'doc', 'doc.id', '=', 'it.'.$parentKey)
                ->leftJoin('products as p', fn ($j) => $j->on('p.id', '=', 'it.product_id')->on('p.business_id', '=', 'it.business_id'))
                ->where('it.business_id', $businessId)
                ->selectRaw('coalesce(sum(case when p.cost_price is not null then it.quantity * p.cost_price else 0 end), 0) as cost,
                    coalesce(sum(case when p.cost_price is null then 1 else 0 end), 0) as unknown')->first();

            return [(int) $rows->cost, (int) $rows->unknown];
        };
        [$costA, $unknownA] = $cost('invoice_items', 'invoices', 'invoice_id', $invoices());
        [$costB, $unknownB] = $cost('order_items', 'orders', 'order_id', $orders());

        $spent = DB::table('expenses')->where('business_id', $businessId)->where('spent_on', '>=', $monthStart)->where('spent_on', '<', $monthEnd)
            ->groupBy('category')->selectRaw('category, sum(amount) as total')->pluck('total', 'category')->map(fn ($v) => (int) $v)->all();
        // Stock bought is already counted as the cost of what was sold, so it is shown but not taken off twice.
        $running = array_sum($spent) - ($spent['STOCK'] ?? 0);

        $sales = $invoiced + $ordered;
        $cogs = $costA + $costB;

        return [
            'month' => $month, 'sales' => $sales, 'invoiced' => $invoiced, 'orders' => $ordered, 'costOfGoods' => $cogs,
            'costUnknownLines' => $unknownA + $unknownB, 'expenses' => array_sum($spent), 'expensesByCategory' => (object) $spent,
            'profit' => $sales - $cogs - $running,
            'owedToYou' => (int) DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->selectRaw('coalesce(sum(greatest(cast(total as signed) - cast(paid_total as signed), 0)), 0) as t')->value('t'),
            'youOwe' => (int) DB::table('bills')->where('business_id', $businessId)->whereNull('paid_on')->sum('amount'),
        ];
    }

    // ---- The forecast ---------------------------------------------------------------------------------

    /**
     * @return array<string, mixed>
     */
    public static function forecast(string $businessId): array
    {
        $settings = DB::table('money_settings')->where('business_id', $businessId)->first();
        if (! $settings || $settings->cash_on_hand === null) {
            return ['ready' => false, 'reason' => 'CASH'];
        }
        $today = self::today();
        $min = (int) $settings->min_cash;
        $cash = (int) $settings->cash_on_hand;
        $age = max(1, (int) Carbon::parse(DB::table('businesses')->where('id', $businessId)->value('created_at'))->diffInDays(now(), true));

        // Everyday sales: money that arrived at once (counter sales, invoices paid within a day, paid online orders).
        $salesDays = max(7, min(28, $age));
        $since = $today->copy()->subDays(28)->toDateString();
        $immediate = (int) DB::table('invoice_payments as p')->join('invoices as i', fn ($j) => $j->on('i.id', '=', 'p.invoice_id')->on('i.business_id', '=', 'p.business_id'))
            ->where('p.business_id', $businessId)->where('p.status', 'PAID')->where('p.paid_on', '>=', $since)->where('i.status', '!=', 'VOID')
            ->whereRaw('p.paid_on <= DATE_ADD(DATE(COALESCE(i.sent_at, i.created_at)), INTERVAL 1 DAY)')->sum('p.amount');
        $online = (int) DB::table('orders')->where('business_id', $businessId)->whereNull('cancelled_at')->where('paid_at', '>=', $since)->selectRaw('coalesce(sum(subtotal + delivery_fee), 0) as t')->value('t');
        $salesPerDay = ($immediate + $online) / $salesDays;

        // Everyday spending: expenses that did not come from a bill (bills are listed separately below).
        $spendDays = max(7, min(self::HORIZON, $age));
        $spendSince = $today->copy()->subDays(self::HORIZON)->toDateString();
        $spendTotal = (int) DB::table('expenses')->where('business_id', $businessId)->whereNull('bill_id')->where('spent_on', '>=', $spendSince)->sum('amount');
        $recorded = DB::table('expenses')->where('business_id', $businessId)->where('spent_on', '>=', $today->copy()->subDays(30)->toDateString())->count();
        $spendPerDay = $spendTotal / $spendDays;

        $end = $today->copy()->addDays(self::HORIZON);
        $in = [[], []];      // [scenario][day offset] => kobo from invoices
        $out = [];           // day offset => kobo from bills

        $owed = DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->whereRaw('total > paid_total')
            ->get(['total', 'paid_total', 'due_date', 'sent_at']);
        $receivable = 0;
        $overdue = 0;
        foreach ($owed as $inv) {
            $left = (int) $inv->total - (int) $inv->paid_total;
            $due = Carbon::parse($inv->due_date ?: Carbon::parse($inv->sent_at, config('app.timezone'))->setTimezone(self::TZ)->toDateString(), self::TZ)->startOfDay();
            $late = (int) $due->diffInDays($today, false);     // positive when overdue
            $receivable += $left;
            if ($late > 0) {
                $overdue += $left;
            }
            [$when, $chance] = match (true) {
                $late <= 0 => [$due->copy()->addDays(5), self::ON_TIME],
                $late <= 30 => [$today->copy()->addDays(10), self::LATE],
                default => [$today->copy()->addDays(30), self::VERY_LATE],
            };
            $offset = max(1, (int) $today->diffInDays($when, false));
            if ($offset <= self::HORIZON) {
                foreach ([0, 1] as $s) {
                    $in[$s][$offset] = ($in[$s][$offset] ?? 0) + (int) round($left * $chance[$s]);
                }
            }
        }

        $payable = 0;
        $payableOverdue = 0;
        foreach (DB::table('bills')->where('business_id', $businessId)->whereNull('paid_on')->get() as $bill) {
            $payable += (int) $bill->amount;
            $due = Carbon::parse($bill->due_on, self::TZ)->startOfDay();
            if ($due->lt($today)) {
                $payableOverdue += (int) $bill->amount;
                $out[1] = ($out[1] ?? 0) + (int) $bill->amount;      // already late: assume it is paid tomorrow
                if (! $bill->repeat) {
                    continue;
                }
                while ($due->lt($today)) {
                    $due = Bill::next($bill->repeat, $due, $bill->anchor_day);
                }
            }
            while ($due->lte($end)) {
                $offset = (int) $today->diffInDays($due, false);
                if ($offset >= 1) {
                    $out[$offset] = ($out[$offset] ?? 0) + (int) $bill->amount;
                } elseif ($offset === 0) {
                    $out[1] = ($out[1] ?? 0) + (int) $bill->amount;
                }
                if (! $bill->repeat) {
                    break;
                }
                $due = Bill::next($bill->repeat, $due, $bill->anchor_day);
            }
        }

        $days = [];
        $bal = [$cash, $cash];
        $first = [null, null];
        $lowest = ['amount' => $cash, 'date' => $today->toDateString()];
        for ($d = 1; $d <= self::HORIZON; $d++) {
            $date = $today->copy()->addDays($d)->toDateString();
            $bal[0] += (int) round($salesPerDay) + ($in[0][$d] ?? 0) - (int) round($spendPerDay) - ($out[$d] ?? 0);
            $bal[1] += (int) round($salesPerDay * 0.7) + ($in[1][$d] ?? 0) - (int) round($spendPerDay * 1.1) - ($out[$d] ?? 0);
            foreach ([0, 1] as $s) {
                if ($first[$s] === null && $bal[$s] < $min) {
                    $first[$s] = [$date, $d];
                }
            }
            if ($bal[0] < $lowest['amount']) {
                $lowest = ['amount' => $bal[0], 'date' => $date];
            }
            $days[] = ['date' => $date, 'expected' => $bal[0], 'cautious' => $bal[1]];
        }

        $level = $first[0] ? 'SHORT' : ($first[1] ? 'TIGHT' : 'OK');
        $hit = $first[0] ?? $first[1];

        $notes = [];
        if ($recorded === 0) {
            $notes[] = 'NO_SPENDING';
        }
        if ($salesPerDay == 0.0) {
            $notes[] = 'NO_SALES';
        }
        $stale = Carbon::parse($settings->cash_as_of ?: $today->toDateString(), self::TZ)->diffInDays($today, true) > 7;
        if ($stale) {
            $notes[] = 'STALE_CASH';
        }

        return [
            'ready' => true, 'cash' => $cash, 'asOf' => $settings->cash_as_of, 'minCash' => $min,
            'level' => $level, 'on' => $hit ? $hit[0] : null, 'inDays' => $hit ? $hit[1] : null,
            'lowest' => $lowest, 'days' => $days,
            'next30' => [
                'salesIn' => (int) round($salesPerDay * 30), 'invoicesIn' => array_sum(array_filter($in[0], fn ($k) => $k <= 30, ARRAY_FILTER_USE_KEY)),
                'billsOut' => array_sum(array_filter($out, fn ($k) => $k <= 30, ARRAY_FILTER_USE_KEY)), 'runningOut' => (int) round($spendPerDay * 30),
            ],
            'owedToYou' => $receivable, 'owedOverdue' => $overdue, 'youOwe' => $payable, 'youOweOverdue' => $payableOverdue,
            'basis' => ['salesPerDay' => (int) round($salesPerDay), 'spendPerDay' => (int) round($spendPerDay), 'salesDays' => $salesDays, 'spendDays' => $spendDays],
            'notes' => $notes,
        ];
    }

    // ---- The nudge ------------------------------------------------------------------------------------

    /** Tells the owners, at most once a week, when the forecast says cash will run short. */
    public static function cashWarnings(): void
    {
        $current = app(CurrentBusiness::class);
        if (now(self::TZ)->hour < 7) {
            return;
        }
        foreach (Business::query()->pluck('id') as $businessId) {
            try {
                $current->runFor($businessId, function () use ($businessId) {
                    if (! Plans::allows($businessId, 'forecast')) {
                        return;
                    }
                    $s = self::settings();
                    if ($s->cash_on_hand === null || ($s->warned_at && $s->warned_at->gt(now()->subDays(7)))) {
                        return;
                    }
                    $f = self::forecast($businessId);
                    if (! ($f['ready'] ?? false) || $f['level'] !== 'SHORT' || $f['inDays'] > 28) {
                        return;
                    }
                    // Claim this week's warning first, so two overlapping runs cannot both send it.
                    $claimed = MoneySettings::withoutGlobalScope('business')->where('business_id', $businessId)
                        ->where(fn ($q) => $q->whereNull('warned_at')->orWhere('warned_at', '<', now()->subDays(7)))->update(['warned_at' => now()]);
                    if ($claimed !== 1) {
                        return;
                    }
                    $when = Carbon::parse($f['on'], self::TZ)->format('j M');
                    $owners = DB::table('memberships')->where('business_id', $businessId)->where('role', 'OWNER_ADMIN')->pluck('user_id');
                    foreach ($owners as $ownerId) {
                        Notification::create(['type' => 'CASH', 'message' => "Cash may run short around {$when} (about {$f['inDays']} days from now). Open Money to see why.", 'target_user_id' => $ownerId]);
                    }
                });
            } catch (Throwable $e) {
                report($e);
            }
        }
    }
}
