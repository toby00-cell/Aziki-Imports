<?php

namespace App\Support;

use App\Models\Business;
use App\Models\Notification;
use App\Models\TaxProfile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * A tax-readiness checklist and the dates that matter. It is a checklist built from published rules, not tax advice:
 * the owner or their accountant decides what applies. The figures live in config/tax.php.
 */
class Tax
{
    public const TZ = 'Africa/Lagos';

    /** Once-off things to have in place. 'auto' ones are worked out from what is recorded in Thousnd Business. */
    public const ITEMS = [
        'registered' => ['title' => 'Business is registered with the CAC', 'detail' => 'A registered business name or company, with its registration number.', 'auto' => false],
        'tin' => ['title' => 'Tax ID number (TIN) is on file', 'detail' => 'Every business needs a TIN. Add it in invoice settings and it shows on your invoices.', 'auto' => true, 'link' => '/admin/invoice-settings'],
        'bank' => ['title' => 'Business money goes through a business account', 'detail' => 'Keep it apart from your personal account so the records are clear.', 'auto' => false],
        'sales' => ['title' => 'Sales are being recorded', 'detail' => 'At least one invoice or order in the last 30 days.', 'auto' => true, 'link' => '/admin/invoices'],
        'spending' => ['title' => 'Spending is being recorded', 'detail' => 'At least one expense in the last 30 days.', 'auto' => true, 'link' => '/admin/money'],
        'report' => ['title' => "Last month's report went to your accountant", 'detail' => 'Send the monthly report or an accountant link.', 'auto' => false, 'link' => '/admin/monthly-report'],
        'records' => ['title' => 'Invoices, receipts and bank statements are kept', 'detail' => 'Keep a copy of the paperwork for each year. Your accountant can tell you how long.', 'auto' => false],
    ];

    public static function today(): Carbon
    {
        return now(self::TZ)->startOfDay();
    }

    public static function profile(): ?TaxProfile
    {
        return TaxProfile::find(app(CurrentBusiness::class)->id());
    }

    /** Sales without VAT in the last 12 months, from invoices sent and online or counter orders. */
    public static function turnover(string $businessId): int
    {
        $from = now()->subDays(365);
        $invoiced = (int) DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->where('sent_at', '>=', $from)
            ->selectRaw('coalesce(sum(cast(total as signed) - cast(vat_amount as signed)), 0) as t')->value('t');
        $ordered = (int) DB::table('orders')->where('business_id', $businessId)->whereNull('cancelled_at')
            ->where(fn ($q) => $q->whereNotNull('paid_at')->orWhere('fulfillment_status', 'COMPLETED'))->where('created_at', '>=', $from)->sum('subtotal');

        return $invoiced + $ordered;
    }

    /** Every date that applies to this business in the window from two weeks ago to three months ahead, soonest first. */
    public static function deadlines(TaxProfile $p, ?Carbon $today = null): array
    {
        $today ??= self::today();
        $from = $today->copy()->subDays(14);
        $to = $today->copy()->addDays(90);
        $checks = $p->checks ?? [];
        $out = [];
        $add = function (string $key, string $title, string $detail, Carbon $date) use (&$out, $today, $from, $to, $checks) {
            if ($date->lt($from) || $date->gt($to)) {
                return;
            }
            // A weekend date means file on the working day before it.
            $planBy = $date->copy();
            while ($planBy->isWeekend()) {
                $planBy->subDay();
            }
            $out[] = ['key' => $key, 'title' => $title, 'detail' => $detail, 'date' => $date->toDateString(), 'planBy' => $planBy->toDateString(),
                'daysLeft' => (int) $today->diffInDays($planBy, false), 'filed' => isset($checks[$key]), 'weekend' => $date->isWeekend()];
        };

        $monthly = function (string $prefix, int $day, string $titleFmt, string $detail) use ($add, $today) {
            // Last month's figures are due this month: look a month back and a few months on.
            for ($i = -2; $i <= 4; $i++) {
                $due = $today->copy()->startOfMonth()->addMonths($i)->day($day);
                $period = $due->copy()->startOfMonth()->subMonth();
                $add($prefix.':'.$period->format('Y-m'), sprintf($titleFmt, $period->format('F Y')), $detail, $due);
            }
        };
        if ($p->vat_registered) {
            $monthly('vat', 21, 'VAT return for %s', 'File the return and pay the VAT you collected, even if it is nil.');
        }
        if ($p->pays_staff) {
            $monthly('paye', 10, 'PAYE for %s', 'Pay the tax taken from staff salaries to your state tax office.');
        }
        if ($p->withholds) {
            $monthly('wht', 21, 'Withholding tax for %s', 'Pay the tax you held back when paying suppliers.');
        }
        for ($y = $today->year; $y <= $today->year + 1; $y++) {
            if ($p->pays_staff) {
                $add('payeReturn:'.($y - 1), 'Yearly PAYE return for '.($y - 1), 'The employer return for the year, to your state tax office.', Carbon::create($y, 1, 31, 0, 0, 0, self::TZ));
            }
            if ($p->structure === 'SOLE') {
                $add('personal:'.($y - 1), 'Your yearly income tax return for '.($y - 1), 'For people running a business in their own name, to your state tax office.', Carbon::create($y, 3, 31, 0, 0, 0, self::TZ));
            }
        }
        if ($p->structure === 'COMPANY') {
            for ($y = $today->year - 1; $y <= $today->year + 1; $y++) {
                $yearEnd = Carbon::create($y, $p->year_end_month, 1, 0, 0, 0, self::TZ)->endOfMonth()->startOfDay();
                $due = $yearEnd->copy()->addMonthsNoOverflow(6)->endOfMonth()->startOfDay();
                $add('company:'.$yearEnd->format('Y-m'), 'Company tax return for the year ended '.$yearEnd->format('j F Y'), 'File it even if the company made a loss or did not trade.', $due);
            }
        }
        usort($out, fn ($a, $b) => [$a['planBy'], $a['key']] <=> [$b['planBy'], $b['key']]);

        return $out;
    }

    /** @return array<int, array<string, mixed>> */
    public static function checklist(string $businessId, ?TaxProfile $p): array
    {
        $checks = $p?->checks ?? [];
        $settings = DB::table('invoice_settings')->where('business_id', $businessId)->first();
        $since = now()->subDays(30);
        $auto = [
            'tin' => trim((string) ($settings->tax_id ?? '')) !== '',
            'sales' => DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->where('sent_at', '>=', $since)->exists()
                || DB::table('orders')->where('business_id', $businessId)->whereNull('cancelled_at')->where('created_at', '>=', $since)->exists(),
            'spending' => DB::table('expenses')->where('business_id', $businessId)->where('spent_on', '>=', self::today()->subDays(30)->toDateString())->exists(),
            'vatOnInvoices' => (bool) ($settings->vat_default ?? false),
        ];
        $items = self::ITEMS;
        if ($p?->vat_registered) {
            $items['vatOnInvoices'] = ['title' => 'Invoices add VAT by default', 'detail' => 'Turn on VAT in invoice settings so each invoice shows it.', 'auto' => true, 'link' => '/admin/invoice-settings'];
        }
        if ($p?->pays_staff) {
            $items['staff'] = ['title' => 'Staff list and salary records are up to date', 'detail' => 'You need them to work out and pay PAYE.', 'auto' => false];
        }

        $rows = [];
        foreach ($items as $key => $i) {
            $done = $i['auto'] ? (bool) $auto[$key] : isset($checks[$key]);
            $rows[] = ['key' => $key, 'title' => $i['title'], 'detail' => $i['detail'], 'auto' => $i['auto'], 'done' => $done,
                'doneOn' => ! $i['auto'] ? ($checks[$key] ?? null) : null, 'link' => $i['link'] ?? null];
        }

        return $rows;
    }

    public static function report(string $businessId): array
    {
        $p = TaxProfile::find($businessId);
        $turnover = self::turnover($businessId);
        $small = (int) config('tax.small_business_turnover');

        return [
            'asOf' => self::today()->toDateString(),
            'rulesCheckedOn' => config('tax.checked_on'),
            'profile' => $p ? ['structure' => $p->structure, 'vatRegistered' => $p->vat_registered, 'paysStaff' => $p->pays_staff, 'withholds' => $p->withholds, 'yearEndMonth' => $p->year_end_month] : null,
            'checklist' => self::checklist($businessId, $p),
            'deadlines' => $p ? self::deadlines($p) : [],
            'turnover' => ['last12Months' => $turnover, 'smallBusinessLimit' => $small, 'otherVatLimit' => (int) config('tax.vat_other_reference'),
                'withinSmallBusinessLimit' => $turnover <= $small, 'percentOfLimit' => (int) min(999, round($turnover * 100 / max(1, $small)))],
            'sources' => config('tax.sources'),
        ];
    }

    /** Tell each owner once when a date is close, and once more if it was missed. Runs with the regular tick. */
    public static function reminders(): void
    {
        if (now(self::TZ)->hour < 7) {
            return;
        }
        $current = app(CurrentBusiness::class);
        $today = self::today();
        $before = (int) config('tax.remind_days_before');
        $after = (int) config('tax.remind_days_after');
        foreach (TaxProfile::withoutGlobalScope('business')->pluck('business_id') as $businessId) {
            try {
                $current->runFor($businessId, function () use ($businessId, $today, $before, $after) {
                    if (! Plans::allows($businessId, 'tax')) {
                        return;
                    }
                    DB::transaction(function () use ($businessId, $today, $before, $after) {
                        // Lock the row so two overlapping runs cannot both send the same reminder.
                        $p = TaxProfile::withoutGlobalScope('business')->where('business_id', $businessId)->lockForUpdate()->first();
                        if (! $p) {
                            return;
                        }
                        $sent = $p->reminded ?? [];
                        $new = [];
                        foreach (self::deadlines($p, $today) as $d) {
                            if ($d['filed']) {
                                continue;
                            }
                            $kind = $d['daysLeft'] < 0 && $d['daysLeft'] >= -$after ? 'late' : ($d['daysLeft'] >= 0 && $d['daysLeft'] <= $before ? 'soon' : null);
                            // A business that only just answered the questions is not told about dates from before it began.
                            if ($kind === 'late' && $p->created_at && $p->created_at->copy()->setTimezone(self::TZ)->toDateString() > $d['planBy']) {
                                continue;
                            }
                            if ($kind === null || isset($sent[$d['key'].':'.$kind])) {
                                continue;
                            }
                            $when = Carbon::parse($d['planBy'], self::TZ)->format('D j M');
                            $new[$d['key'].':'.$kind] = [$kind === 'late' ? "Missed? {$d['title']} was due {$when}. Open Tax to mark it done or see what to do." : "{$d['title']} is due {$when}. Open Tax for the checklist.", $d['key']];
                        }
                        $owners = DB::table('memberships')->where('business_id', $businessId)->where('role', 'OWNER_ADMIN')->pluck('user_id');
                        if (! $new || $owners->isEmpty()) {
                            return;
                        }
                        foreach ($new as $key => [$message]) {
                            foreach ($owners as $ownerId) {
                                Notification::create(['type' => 'TAX', 'message' => $message, 'target_user_id' => $ownerId]);
                            }
                            $sent[$key] = $today->toDateString();
                        }
                        // Keep the memory short: reminders for dates long gone are never needed again.
                        $p->reminded = array_slice($sent, -60, null, true);
                        $p->save();
                    });
                });
            } catch (Throwable $e) {
                report($e);
            }
        }
    }
}
