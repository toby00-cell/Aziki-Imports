<?php

namespace App\Support;

use App\Models\Activity;
use App\Models\Business;
use App\Models\Invoice;
use App\Models\MonitorSettings;
use App\Models\Notification;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * What happens in the business, written down as it happens, so the owner can read it when they are away.
 * Recording never breaks the real work: a failure here is reported and ignored.
 */
class Monitor
{
    public const TZ = 'Africa/Lagos';

    public static function naira(int $kobo): string
    {
        return '₦'.number_format($kobo / 100, 2);
    }

    public static function settings(): MonitorSettings
    {
        $id = app(CurrentBusiness::class)->id();
        DB::table('monitor_settings')->insertOrIgnore(['business_id' => $id, 'created_at' => now(), 'updated_at' => now()]);

        return MonitorSettings::findOrFail($id); // read back, so the column defaults are filled in
    }

    /** True when $at falls outside the business's opening hours (local time). Overnight hours are handled. */
    public static function outsideHours(MonitorSettings $s, ?Carbon $at = null): bool
    {
        $now = ($at ?? now())->copy()->setTimezone(self::TZ)->format('H:i');
        if ($s->opens === $s->closes) {
            return false;
        }

        return $s->opens < $s->closes
            ? ($now < $s->opens || $now >= $s->closes)
            : ($now < $s->opens && $now >= $s->closes);
    }

    /**
     * @param  bool  $watch  something the owner should look at
     * @param  bool  $hours  also flag it when a team member does it outside opening hours
     */
    public static function log(string $type, string $summary, ?User $user = null, ?int $amount = null, ?string $ref = null, bool $watch = false, bool $hours = false, ?string $role = null): void
    {
        try {
            $current = app(CurrentBusiness::class);
            $businessId = $current->id();
            $settings = self::settings();
            if ($hours && $settings->after_hours && in_array($role ?? $current->role(), ['STAFF', 'MANAGER'], true) && self::outsideHours($settings)) {
                $watch = true;
                $summary .= ' (outside opening hours)';
            }
            $summary = mb_substr($summary, 0, 300);
            Activity::create(['user_id' => $user?->id, 'user_name' => $user?->name, 'type' => $type, 'summary' => $summary,
                'amount' => $amount, 'ref' => $ref, 'watch' => $watch, 'created_at' => now()]);
            if ($watch && Plans::allows($businessId, 'alerts')) {
                self::tellOwners('WATCH', $summary);
            }
        } catch (Throwable $e) {
            report($e);
        }
    }

    /** Owners only: these notes carry money and staff behaviour. */
    private static function tellOwners(string $type, string $message): void
    {
        $owners = DB::table('memberships')->where('business_id', app(CurrentBusiness::class)->id())->where('role', 'OWNER_ADMIN')->pluck('user_id');
        foreach ($owners as $ownerId) {
            Notification::create(['type' => $type, 'message' => mb_substr($message, 0, 500), 'target_user_id' => $ownerId]);
        }
    }

    private static function who(?User $user): string
    {
        return $user?->name ?: 'Someone';
    }

    // ---- The events ----------------------------------------------------------------------------------

    /** A sale or an invoice has just been sent (and, for a counter sale, paid). */
    public static function sent(Invoice $invoice, ?User $user, bool $counter): void
    {
        try {
            self::recordSent($invoice, $user, $counter);
        } catch (Throwable $e) {
            report($e);
        }
    }

    private static function recordSent(Invoice $invoice, ?User $user, bool $counter): void
    {
        $s = self::settings();
        $gross = $invoice->subtotal;
        $percent = $gross > 0 ? intdiv($invoice->discount * 100, $gross) : 0;
        $discounted = $s->discount_percent > 0 && $percent >= $s->discount_percent;
        $big = $s->big_amount > 0 && $invoice->total >= $s->big_amount;
        $what = $counter ? 'sale' : 'invoice';
        $text = self::who($user)." recorded a {$what} {$invoice->number} for ".self::naira($invoice->total);
        if ($discounted) {
            $text .= " with a {$percent}% discount";
        }
        if ($big && ! $discounted) {
            $text .= ' (large amount)';
        }
        self::log($counter ? 'SALE' : 'INVOICE', $text, $user, $invoice->total, $invoice->id, $discounted || $big, true);
    }

    public static function paid(Invoice $invoice, int $amount, string $method, ?User $user): void
    {
        try {
            $s = self::settings();
            self::log('PAYMENT', self::who($user).' recorded '.self::naira($amount).' '.strtolower($method)." on {$invoice->number}",
                $user, $amount, $invoice->id, $s->big_amount > 0 && $amount >= $s->big_amount, true);
        } catch (Throwable $e) {
            report($e);
        }
    }

    public static function unpaid(Invoice $invoice, int $amount, ?User $user): void
    {
        self::log('PAYMENT_REMOVED', self::who($user).' removed a '.self::naira($amount)." payment from {$invoice->number}", $user, $amount, $invoice->id, true);
    }

    public static function voided(Invoice $invoice, string $reason, ?User $user): void
    {
        self::log('VOID', self::who($user)." voided {$invoice->number} (".self::naira($invoice->total)."): {$reason}", $user, $invoice->total, $invoice->id, true);
    }

    public static function withdrew(string $productId, int $quantity, string $reason, ?User $user): void
    {
        try {
            $name = (string) Product::whereKey($productId)->value('name');
            self::log('WITHDRAWAL', self::who($user)." took out {$quantity} × {$name}: {$reason}", $user, null, $productId, false, true);
        } catch (Throwable $e) {
            report($e);
        }
    }

    public static function received(string $supplierRef, int $units, ?User $user): void
    {
        self::log('STOCK_IN', self::who($user)." received {$units} units ({$supplierRef})", $user, null, null, false, true);
    }

    public static function repriced(string $productName, int $old, int $new, ?User $user, ?string $ref = null): void
    {
        self::log('PRICE', self::who($user)." changed the price of {$productName} from ".self::naira($old).' to '.self::naira($new), $user, $new, $ref, true);
    }

    public static function login(User $user, string $role): void
    {
        self::log('LOGIN', "{$user->name} signed in", $user, null, null, false, true, $role);
    }

    public static function order(string $text, ?User $user = null, bool $watch = false, ?int $amount = null, ?string $ref = null): void
    {
        self::log('ORDER', $text, $user, $amount, $ref, $watch);
    }

    public static function team(string $text, ?User $user): void
    {
        self::log('TEAM', $text, $user);
    }

    // ---- Reading it back -----------------------------------------------------------------------------

    /** Start and end of a local day as app-timezone Carbons. */
    public static function day(?string $date = null): array
    {
        $start = Carbon::parse($date ?: now(self::TZ)->toDateString(), self::TZ)->startOfDay();

        return [$start->copy()->setTimezone(config('app.timezone')), $start->copy()->addDay()->setTimezone(config('app.timezone')), $start->toDateString()];
    }

    public static function summary(?string $date = null, ?array $window = null): array
    {
        $businessId = app(CurrentBusiness::class)->id();
        [$from, $to, $label] = $window ?? self::day($date);

        $sales = DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->where('sent_at', '>=', $from)->where('sent_at', '<', $to)
            ->selectRaw('COUNT(*) AS n, COALESCE(SUM(total),0) AS total')->first();
        $cash = DB::table('invoice_payments')->where('business_id', $businessId)->where('status', 'PAID')->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->selectRaw("COALESCE(SUM(amount),0) AS total, COALESCE(SUM(CASE WHEN method='CASH' THEN amount ELSE 0 END),0) AS cash")->first();
        $owed = DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->whereColumn('paid_total', '<', 'total')
            ->selectRaw('COALESCE(SUM(total - paid_total),0) AS owed, COALESCE(SUM(CASE WHEN due_date < ? THEN total - paid_total ELSE 0 END),0) AS overdue', [now(self::TZ)->toDateString()])->first();
        $orders = DB::table('orders')->where('business_id', $businessId)->where('created_at', '>=', $from)->where('created_at', '<', $to)->count();
        $voids = Activity::where('type', 'VOID')->where('created_at', '>=', $from)->where('created_at', '<', $to)->count();
        $watch = Activity::where('watch', true)->where('created_at', '>=', $from)->where('created_at', '<', $to)->count();
        $low = DB::table('products')->where('products.business_id', $businessId)->whereNull('archived_at')
            ->leftJoin('inventory', function ($j) {
                $j->on('inventory.product_id', '=', 'products.id')->on('inventory.business_id', '=', 'products.business_id');
            })->groupBy('products.id', 'products.low_stock_threshold')
            ->havingRaw('COALESCE(SUM(inventory.quantity),0) <= products.low_stock_threshold')->select('products.id')->get()->count();

        return ['date' => $label, 'sales' => (int) $sales->n, 'salesTotal' => (int) $sales->total, 'cashIn' => (int) $cash->total, 'cashInHand' => (int) $cash->cash,
            'owed' => (int) $owed->owed, 'overdue' => (int) $owed->overdue, 'orders' => $orders, 'voids' => $voids, 'flagged' => $watch, 'lowStock' => $low];
    }

    public static function summaryText(array $s): string
    {
        return "Today: {$s['sales']} sales (".self::naira($s['salesTotal']).'), '.self::naira($s['cashIn']).' received, '
            .self::naira($s['owed']).' owed to you'.($s['voids'] ? ", {$s['voids']} voided" : '').($s['flagged'] ? ", {$s['flagged']} to look at" : '')
            .($s['lowStock'] ? ", {$s['lowStock']} products low" : '').'.';
    }

    /** Writes each eligible business's daily summary once, after closing time. Run often; it only acts once a day. */
    public static function dailySummaries(): void
    {
        $current = app(CurrentBusiness::class);
        $local = now(self::TZ);
        foreach (Business::query()->pluck('id') as $businessId) {
            try {
                $current->runFor($businessId, function () use ($businessId, $local) {
                    if (! Plans::allows($businessId, 'activity')) {
                        return;
                    }
                    $s = self::settings();
                    if (! $s->daily_summary) {
                        return;
                    }
                    // The latest closing time that has passed. Due for up to 6 hours after it, once.
                    $close = $local->copy()->setTimeFromTimeString($s->closes);
                    if ($close->gt($local)) {
                        $close->subDay();
                    }
                    if ($close->diffInMinutes($local) > 360) {
                        return;
                    }
                    $at = $close->copy()->setTimezone(config('app.timezone'));
                    if (Notification::where('type', 'SUMMARY')->where('created_at', '>=', $at)->exists()) {
                        return;
                    }
                    // A normal day is the calendar day it closed on; hours that run past midnight cover the 24 hours up to closing.
                    $window = $s->closes > $s->opens ? self::day($close->toDateString())
                        : [$at->copy()->subDay(), $at, $close->toDateString()];
                    self::tellOwners('SUMMARY', self::summaryText(self::summary(null, $window)));
                });
            } catch (Throwable $e) {
                report($e);
            }
        }
    }

    public static function prune(int $days = 90): int
    {
        return DB::table('activity_log')->where('created_at', '<', now()->subDays($days))->delete();
    }
}
