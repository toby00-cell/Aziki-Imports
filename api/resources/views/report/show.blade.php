@php
    $money = fn ($kobo) => ($kobo < 0 ? '-' : '').\App\Support\Money::format(abs((int) $kobo));
    $s = $r['summary'];
    $labels = ['CASH' => 'Cash', 'TRANSFER' => 'Transfer', 'POS' => 'POS', 'ONLINE' => 'Online', 'OTHER' => 'Other'];
    $cats = collect((array) $s['expensesByCategory'])->sortDesc();
@endphp
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="referrer" content="no-referrer">
    <title>Report {{ $r['label'] }} · {{ $r['business']['name'] }}</title>
    <style>
        :root { --ink: #1d2327; --muted: #667; --line: #e4e6e0; }
        * { box-sizing: border-box; }
        body { margin: 0; background: #f3f4f1; color: var(--ink); font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
        .sheet { max-width: 900px; margin: 0 auto; background: #fff; padding: 24px 18px 36px; }
        @media (min-width: 900px) { .sheet { margin: 24px auto; border-radius: 12px; padding: 40px; box-shadow: 0 1px 6px rgba(0,0,0,.08); } }
        h1 { font-size: 24px; margin: 0; overflow-wrap: anywhere; }
        h2 { font-size: 17px; margin: 32px 0 6px; padding-bottom: 6px; border-bottom: 2px solid var(--ink); }
        .small { font-size: 13px; color: var(--muted); }
        .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; margin-bottom: 18px; }
        .bar a, .bar button { display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border: 1px solid var(--ink); border-radius: 8px; background: #fff; color: var(--ink); font: inherit; font-size: 14px; text-decoration: none; cursor: pointer; }
        .bar .go { background: #ffc107; border-color: #ffc107; font-weight: 600; }
        .tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 16px; }
        @media (min-width: 700px) { .tiles { grid-template-columns: repeat(4, 1fr); } }
        .tile { background: #f6f7f3; border-radius: 8px; padding: 10px 12px; }
        .tile b { display: block; font-size: 18px; overflow-wrap: anywhere; }
        .scroll { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; font-size: 12px; color: var(--muted); padding: 6px 8px 6px 0; border-bottom: 1px solid var(--ink); white-space: nowrap; }
        td { padding: 7px 8px 7px 0; border-bottom: 1px solid var(--line); vertical-align: top; overflow-wrap: anywhere; }
        .r { text-align: right; white-space: nowrap; }
        tfoot td { font-weight: 700; border-bottom: 0; }
        .note { margin-top: 28px; padding: 12px 14px; background: #f6f7f3; border-radius: 8px; font-size: 13px; color: var(--muted); }
        .note p { margin: 4px 0; }
        @media print { body { background: #fff; font-size: 12px; } .sheet { box-shadow: none; margin: 0; padding: 0; max-width: none; } .noprint { display: none !important; } h2 { break-after: avoid; } tr { break-inside: avoid; } }
    </style>
</head>
<body>
<div class="sheet">
    <div class="bar noprint">
        @if ($printing)
            <button type="button" id="print" class="go">Print or save as PDF</button>
            <span class="small">This page closes itself after 15 minutes.</span>
        @else
            <span>
                <a href="{{ route('accountant.show', ['token' => $token, 'month' => $prev]) }}">&larr; Earlier month</a>
                @if ($next)<a href="{{ route('accountant.show', ['token' => $token, 'month' => $next]) }}">Later month &rarr;</a>@endif
            </span>
            <span>
                <a href="{{ route('accountant.csv', ['token' => $token, 'month' => $r['month']]) }}" class="go">Download spreadsheet</a>
                <button type="button" id="print">Print</button>
            </span>
        @endif
    </div>

    <h1>{{ $r['business']['name'] }}</h1>
    <div class="small">{{ collect([$r['business']['address'], $r['business']['phone'], $r['business']['email']])->filter()->implode(' · ') }}</div>
    @if ($r['business']['taxId'])<div class="small">Tax ID: {{ $r['business']['taxId'] }}</div>@endif
    <p style="margin:14px 0 0"><strong>Monthly report, {{ $r['label'] }}</strong><br><span class="small">Prepared {{ $r['generatedAt'] }} (Lagos time). Amounts in naira.</span></p>

    <div class="tiles">
        <div class="tile"><span class="small">Sales, excluding VAT</span><b>{{ $money($s['sales']) }}</b></div>
        <div class="tile"><span class="small">Cost of what was sold</span><b>{{ $money($s['costOfGoods']) }}</b></div>
        <div class="tile"><span class="small">Spending</span><b>{{ $money($s['expenses']) }}</b></div>
        <div class="tile"><span class="small">Estimated profit</span><b>{{ $money($s['profit']) }}</b></div>
        <div class="tile"><span class="small">VAT collected</span><b>{{ $money($s['vatCollected']) }}</b></div>
        <div class="tile"><span class="small">Invoices sent</span><b>{{ $s['invoiceCount'] }}</b></div>
        <div class="tile"><span class="small">Customers owe you</span><b>{{ $money($s['owedToYou']) }}</b></div>
        <div class="tile"><span class="small">You owe</span><b>{{ $money($s['youOwe']) }}</b></div>
    </div>
    <p class="small">Sales: {{ $money($s['invoiced']) }} from invoices and {{ $money($s['orders']) }} from {{ $s['orderCount'] }} online and counter orders. The last two figures are as of {{ $r['generatedAt'] }}, not the end of the month.</p>

    <h2>Money received on invoices</h2>
    @if (count($r['received']))
        <div class="scroll"><table>
            <thead><tr><th>Method</th><th class="r">Payments</th><th class="r">Amount</th></tr></thead>
            <tbody>@foreach ($r['received'] as $p)<tr><td>{{ $labels[$p['method']] ?? $p['method'] }}</td><td class="r">{{ $p['count'] }}</td><td class="r">{{ $money($p['total']) }}</td></tr>@endforeach</tbody>
            <tfoot><tr><td>Total</td><td class="r">{{ collect($r['received'])->sum('count') }}</td><td class="r">{{ $money(collect($r['received'])->sum('total')) }}</td></tr></tfoot>
        </table></div>
    @else<p class="small">No invoice payments were recorded this month.</p>@endif

    <h2>Invoices sent</h2>
    @if (count($r['invoices']))
        <div class="scroll"><table>
            <thead><tr><th>Number</th><th>Date</th><th>Customer</th><th class="r">Before VAT</th><th class="r">VAT</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th></tr></thead>
            <tbody>@foreach ($r['invoices'] as $i)<tr><td>{{ $i['number'] }}</td><td>{{ $i['date'] }}</td><td>{{ $i['customer'] }}</td><td class="r">{{ $money($i['net']) }}</td><td class="r">{{ $money($i['vat']) }}</td><td class="r">{{ $money($i['total']) }}</td><td class="r">{{ $money($i['paid']) }}</td><td class="r">{{ $money($i['balance']) }}</td></tr>@endforeach</tbody>
            <tfoot><tr><td colspan="3">Total</td><td class="r">{{ $money(collect($r['invoices'])->sum('net')) }}</td><td class="r">{{ $money(collect($r['invoices'])->sum('vat')) }}</td><td class="r">{{ $money(collect($r['invoices'])->sum('total')) }}</td><td class="r">{{ $money(collect($r['invoices'])->sum('paid')) }}</td><td class="r">{{ $money(collect($r['invoices'])->sum('balance')) }}</td></tr></tfoot>
        </table></div>
    @else<p class="small">No invoices were sent this month.</p>@endif

    <h2>Spending</h2>
    @if ($cats->count())
        <div class="scroll"><table>
            <thead><tr><th>Category</th><th class="r">Amount</th></tr></thead>
            <tbody>@foreach ($cats as $cat => $amount)<tr><td>{{ ucfirst(strtolower($cat)) }}@if ($cat === 'STOCK') <span class="small">(counted in cost of what was sold)</span>@endif</td><td class="r">{{ $money($amount) }}</td></tr>@endforeach</tbody>
            <tfoot><tr><td>Total</td><td class="r">{{ $money($s['expenses']) }}</td></tr></tfoot>
        </table></div>
        <div class="scroll" style="margin-top:14px"><table>
            <thead><tr><th>Date</th><th>Category</th><th>Paid to</th><th>Note</th><th class="r">Amount</th></tr></thead>
            <tbody>@foreach ($r['expenses'] as $e)<tr><td>{{ $e['date'] }}</td><td>{{ ucfirst(strtolower($e['category'])) }}</td><td>{{ $e['payee'] }}</td><td>{{ $e['note'] }}@if ($e['fromBill']) <span class="small">(bill)</span>@endif</td><td class="r">{{ $money($e['amount']) }}</td></tr>@endforeach</tbody>
        </table></div>
    @else<p class="small">No spending was recorded this month.</p>@endif

    <h2>Customers who owe you</h2>
    @if (count($r['owed']))
        <div class="scroll"><table>
            <thead><tr><th>Invoice</th><th>Customer</th><th>Due</th><th class="r">Days late</th><th class="r">Balance</th></tr></thead>
            <tbody>@foreach ($r['owed'] as $o)<tr><td>{{ $o['number'] }}</td><td>{{ $o['customer'] }}</td><td>{{ $o['dueDate'] }}</td><td class="r">{{ $o['daysLate'] ?: '' }}</td><td class="r">{{ $money($o['balance']) }}</td></tr>@endforeach</tbody>
        </table></div>
    @else<p class="small">Nobody owes anything on a sent invoice.</p>@endif

    <h2>Bills still to pay</h2>
    @if (count($r['bills']))
        <div class="scroll"><table>
            <thead><tr><th>Pay to</th><th>For</th><th>Due</th><th>Repeats</th><th class="r">Amount</th></tr></thead>
            <tbody>@foreach ($r['bills'] as $b)<tr><td>{{ $b['payee'] }}</td><td>{{ $b['description'] }}</td><td>{{ $b['dueOn'] }}</td><td>{{ $b['repeat'] ? ucfirst(strtolower($b['repeat'])) : '' }}</td><td class="r">{{ $money($b['amount']) }}</td></tr>@endforeach</tbody>
        </table></div>
    @else<p class="small">No bills are waiting to be paid.</p>@endif

    <div class="note">
        @if ($r['truncated'])<p>This report shows the first {{ \App\Support\Report::LIMIT }} rows of a long list. The figures in the boxes at the top cover everything.</p>@endif
        @foreach ($r['notes'] as $n)<p>{{ $n }}</p>@endforeach
    </div>
</div>
<script>{!! $printJs !!}</script>
</body>
</html>
