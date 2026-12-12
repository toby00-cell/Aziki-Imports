<?php

namespace App\Support;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * The monthly report: everything an owner or an accountant needs for one Lagos month, read-only.
 * Figures are from what the owner recorded in Thousnd Business. It is a summary of records, not tax advice.
 */
class Report
{
    public const LIMIT = 1000;

    public static function validMonth(?string $month): bool
    {
        if ($month === null || ! preg_match('/^(20\d\d)-(0[1-9]|1[0-2])$/D', $month)) {
            return false;
        }

        return $month <= now(Finance::TZ)->format('Y-m');
    }

    /** @return array<string, mixed> */
    public static function build(string $businessId, string $month): array
    {
        $start = Carbon::parse($month.'-01', Finance::TZ)->startOfMonth();
        $from = $start->copy()->setTimezone(config('app.timezone'));
        $to = $start->copy()->addMonth()->setTimezone(config('app.timezone'));
        $dayFrom = $start->toDateString();
        $dayTo = $start->copy()->addMonth()->toDateString();
        $local = fn ($ts) => $ts ? Carbon::parse($ts, config('app.timezone'))->setTimezone(Finance::TZ)->toDateString() : null;
        $today = Finance::today();

        $summary = Finance::summary($businessId, $month);
        $business = DB::table('businesses')->where('id', $businessId)->first();
        $settings = DB::table('invoice_settings')->where('business_id', $businessId)->first();

        $invoiceQuery = fn () => DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->where('sent_at', '>=', $from)->where('sent_at', '<', $to);
        $invoices = $invoiceQuery()->orderBy('sent_at')->orderBy('id')->limit(self::LIMIT)
            ->get(['number', 'customer_name', 'sent_at', 'due_date', 'subtotal', 'discount', 'vat_amount', 'total', 'paid_total'])
            ->map(fn ($i) => ['number' => $i->number, 'customer' => $i->customer_name, 'date' => $local($i->sent_at), 'dueDate' => $i->due_date,
                'net' => (int) $i->total - (int) $i->vat_amount, 'vat' => (int) $i->vat_amount, 'total' => (int) $i->total, 'paid' => (int) $i->paid_total,
                'balance' => max(0, (int) $i->total - (int) $i->paid_total)])->all();
        $invoiceCount = (int) $invoiceQuery()->count();
        $vatCollected = (int) $invoiceQuery()->sum('vat_amount');

        $received = DB::table('invoice_payments as pay')->join('invoices as inv', fn ($j) => $j->on('inv.id', '=', 'pay.invoice_id')->on('inv.business_id', '=', 'pay.business_id'))
            ->where('pay.business_id', $businessId)->where('pay.status', 'PAID')->where('inv.status', '!=', 'VOID')
            ->where('pay.paid_on', '>=', $dayFrom)->where('pay.paid_on', '<', $dayTo)
            ->groupBy('pay.method')->selectRaw('pay.method as method, sum(pay.amount) as total, count(*) as n')->get()
            ->map(fn ($r) => ['method' => $r->method, 'total' => (int) $r->total, 'count' => (int) $r->n])->sortBy('method')->values()->all();

        $orderCount = (int) DB::table('orders')->where('business_id', $businessId)->whereNull('cancelled_at')
            ->where(fn ($q) => $q->whereNotNull('paid_at')->orWhere('fulfillment_status', 'COMPLETED'))
            ->where('created_at', '>=', $from)->where('created_at', '<', $to)->count();

        $expenseQuery = fn () => DB::table('expenses')->where('business_id', $businessId)->where('spent_on', '>=', $dayFrom)->where('spent_on', '<', $dayTo);
        $expenses = $expenseQuery()->orderBy('spent_on')->orderBy('id')->limit(self::LIMIT)->get(['spent_on', 'category', 'payee', 'note', 'amount', 'bill_id'])
            ->map(fn ($e) => ['date' => (string) $e->spent_on, 'category' => $e->category, 'payee' => $e->payee, 'note' => $e->note, 'amount' => (int) $e->amount, 'fromBill' => $e->bill_id !== null])->all();
        $expenseCount = (int) $expenseQuery()->count();

        $owed = DB::table('invoices')->where('business_id', $businessId)->where('status', 'SENT')->whereRaw('cast(total as signed) > cast(paid_total as signed)')
            ->orderBy('due_date')->orderBy('id')->limit(self::LIMIT)->get(['number', 'customer_name', 'due_date', 'total', 'paid_total'])
            ->map(function ($i) use ($today) {
                $late = $i->due_date ? max(0, (int) Carbon::parse($i->due_date, Finance::TZ)->startOfDay()->diffInDays($today, false)) : 0;

                return ['number' => $i->number, 'customer' => $i->customer_name, 'dueDate' => $i->due_date, 'balance' => (int) $i->total - (int) $i->paid_total, 'daysLate' => $late];
            })->all();

        $bills = DB::table('bills')->where('business_id', $businessId)->whereNull('paid_on')->orderBy('due_on')->orderBy('id')->limit(self::LIMIT)
            ->get(['payee', 'description', 'kind', 'amount', 'due_on', 'repeat'])
            ->map(fn ($b) => ['payee' => $b->payee, 'description' => $b->description, 'kind' => $b->kind, 'amount' => (int) $b->amount, 'dueOn' => (string) $b->due_on, 'repeat' => $b->repeat])->all();

        return [
            'month' => $month, 'label' => $start->format('F Y'), 'generatedAt' => now(Finance::TZ)->format('j M Y, H:i'),
            'business' => ['name' => $settings?->business_name ?: $business->name, 'address' => $settings?->address, 'phone' => $settings?->phone,
                'email' => $settings?->email, 'taxId' => $settings?->tax_id],
            'summary' => $summary + ['vatCollected' => $vatCollected, 'invoiceCount' => $invoiceCount, 'orderCount' => $orderCount, 'expenseCount' => $expenseCount],
            'invoices' => $invoices, 'received' => $received, 'expenses' => $expenses, 'owed' => $owed, 'bills' => $bills,
            'truncated' => $invoiceCount > self::LIMIT || $expenseCount > self::LIMIT || count($owed) > self::LIMIT || count($bills) > self::LIMIT,
            'notes' => array_values(array_filter([
                $summary['costUnknownLines'] > 0 ? 'Some sold items have no cost price, so the profit figure is higher than it really is.' : null,
                'Sales exclude VAT. Stock bought is counted as the cost of what was sold, so it is not taken off again as spending.',
                'These figures come from what was recorded in Thousnd Business. They are a summary of records, not tax advice.',
            ])),
        ];
    }

    private static function cell(mixed $v): string
    {
        $s = (string) ($v ?? '');
        // A spreadsheet runs text that starts with these as a formula, and the names here come from customers and suppliers.
        if ($s !== '' && in_array($s[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            $s = "'".$s;
        }

        return '"'.str_replace('"', '""', $s).'"';
    }

    private static function naira(int $kobo): string
    {
        return ($kobo < 0 ? '-' : '').number_format(abs($kobo) / 100, 2, '.', '');
    }

    /** One sheet a spreadsheet opens directly: sections one under another. */
    public static function csv(array $r): string
    {
        $lines = [];
        $row = function (array $cells) use (&$lines) {
            $lines[] = implode(',', array_map(fn ($c) => is_int($c) ? (string) $c : (is_array($c) ? $c['num'] : self::cell($c)), $cells));
        };
        $n = fn (int $k) => ['num' => self::naira($k)]; // money goes in unquoted so a spreadsheet reads it as a number; text is always quoted
        $s = $r['summary'];

        $row([$r['business']['name'], 'Monthly report', $r['label']]);
        $row(['Prepared', $r['generatedAt']]);
        if ($r['business']['taxId']) {
            $row(['Tax ID', $r['business']['taxId']]);
        }
        $row([]);
        $row(['Summary (naira)']);
        foreach ([['Sales, excluding VAT', $s['sales']], ['  from invoices', $s['invoiced']], ['  from online and counter orders', $s['orders']],
            ['Cost of what was sold', $s['costOfGoods']], ['Spending, all', $s['expenses']], ['Estimated profit', $s['profit']],
            ['VAT collected on invoices', $s['vatCollected']], ['Customers owe you', $s['owedToYou']], ['You owe', $s['youOwe']]] as [$k, $v]) {
            $row([$k, $n($v)]);
        }
        $row([]);
        $row(['Money received on invoices']);
        $row(['Method', 'Payments', 'Amount']);
        foreach ($r['received'] as $p) {
            $row([$p['method'], $p['count'], $n($p['total'])]);
        }
        $row([]);
        $row(['Invoices sent']);
        $row(['Number', 'Date', 'Customer', 'Before VAT', 'VAT', 'Total', 'Paid', 'Balance']);
        foreach ($r['invoices'] as $i) {
            $row([$i['number'], $i['date'], $i['customer'], $n($i['net']), $n($i['vat']), $n($i['total']), $n($i['paid']), $n($i['balance'])]);
        }
        $row([]);
        $row(['Spending']);
        $row(['Date', 'Category', 'Paid to', 'Note', 'Amount', 'From a bill']);
        foreach ($r['expenses'] as $e) {
            $row([$e['date'], $e['category'], $e['payee'], $e['note'], $n($e['amount']), $e['fromBill'] ? 'yes' : '']);
        }
        $row([]);
        $row(['Customers who owe you, today']);
        $row(['Invoice', 'Customer', 'Due', 'Balance', 'Days late']);
        foreach ($r['owed'] as $o) {
            $row([$o['number'], $o['customer'], $o['dueDate'], $n($o['balance']), $o['daysLate']]);
        }
        $row([]);
        $row(['Bills still to pay, today']);
        $row(['Pay to', 'For', 'Due', 'Amount', 'Repeats']);
        foreach ($r['bills'] as $b) {
            $row([$b['payee'], $b['description'], $b['dueOn'], $n($b['amount']), $b['repeat']]);
        }
        $row([]);
        foreach ($r['notes'] as $note) {
            $row(['Note', $note]);
        }

        return "\xEF\xBB\xBF".implode("\r\n", $lines)."\r\n";
    }
}
