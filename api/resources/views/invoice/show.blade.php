@php
    $money = fn ($kobo) => \App\Support\Money::format((int) $kobo, $currency);
    $state = $invoice->state();
    $label = ['SENT' => 'Unpaid', 'PART_PAID' => 'Part paid', 'OVERDUE' => 'Overdue', 'PAID' => 'Paid', 'VOID' => 'Void'][$state] ?? '';
@endphp
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Invoice {{ $invoice->number }} · {{ $brand }}</title>
    <style>
        :root { --accent: {{ $accent }}; --ink: #1d2327; --muted: #667; }
        * { box-sizing: border-box; }
        body { margin: 0; background: #f3f4f1; color: var(--ink); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
        .sheet { max-width: 760px; margin: 0 auto; background: #fff; padding: 24px 20px 32px; }
        @media (min-width: 800px) { .sheet { margin: 24px auto; border-radius: 12px; padding: 40px; box-shadow: 0 1px 6px rgba(0,0,0,.08); } }
        .top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; }
        .brand { display: flex; gap: 12px; align-items: center; }
        .brand img { width: 52px; height: 52px; object-fit: cover; border-radius: 50%; }
        h1 { font-size: 22px; margin: 0; overflow-wrap: anywhere; }
        .small { font-size: 13px; color: var(--muted); }
        .meta { text-align: right; }
        .meta strong { font-size: 20px; display: block; }
        .badge { display: inline-block; padding: 2px 10px; border-radius: 99px; font-size: 13px; font-weight: 600; background: #eef0ea; }
        .badge.PAID { background: #dff3e3; color: #1c6b30; } .badge.OVERDUE, .badge.VOID { background: #fbe3e1; color: #a1281d; }
        .badge.PART_PAID { background: #fdf0cf; color: #8a5a00; }
        .to { margin: 24px 0 8px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th { text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); padding: 6px 0; border-bottom: 2px solid var(--ink); }
        td { padding: 10px 0; border-bottom: 1px solid #e4e6e0; vertical-align: top; overflow-wrap: anywhere; }
        .r { text-align: right; white-space: nowrap; padding-left: 12px; }
        .totals { margin: 12px 0 0 auto; width: 100%; max-width: 320px; }
        .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
        .totals .due { font-size: 20px; font-weight: 700; border-top: 2px solid var(--ink); margin-top: 6px; padding-top: 8px; }
        .box { background: #f6f7f3; border-radius: 10px; padding: 14px 16px; margin-top: 20px; }
        .notice { background: #fbe3e1; border-radius: 10px; padding: 12px 16px; margin-bottom: 16px; }
        .button { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 22px; border: 1px solid var(--accent); border-radius: 10px; background: var(--accent); color: #fff; font: inherit; font-weight: 600; cursor: pointer; width: 100%; }
        .button.outline { background: #fff; color: var(--accent); margin-top: 10px; }
        input[type=email] { width: 100%; min-height: 46px; padding: 0 14px; margin: 8px 0; border: 1px solid #c9c9c9; border-radius: 10px; font: inherit; }
        @media print { body { background: #fff; } .sheet { box-shadow: none; margin: 0; padding: 0; } .noprint { display: none !important; } }
    </style>
</head>
<body>
<div class="sheet">
    @if ($notice)<div class="notice">{{ $notice }}</div>@endif
    @if ($invoice->status === 'VOID')<div class="notice">This invoice was cancelled. Nothing is owed on it.</div>@endif

    <div class="top">
        <div class="brand">
            @if ($logo)<img src="{{ $logo }}" alt="">@endif
            <div>
                <h1>{{ $brand }}</h1>
                @if ($settings?->address)<div class="small">{{ $settings->address }}</div>@endif
                <div class="small">{{ collect([$settings?->phone, $settings?->email])->filter()->implode(' · ') }}</div>
                @if ($settings?->tax_id)<div class="small">Tax ID: {{ $settings->tax_id }}</div>@endif
            </div>
        </div>
        <div class="meta">
            <strong>Invoice {{ $invoice->number }}</strong>
            <span class="badge {{ $state }}">{{ $label }}</span>
            <div class="small">Issued {{ $invoice->sent_at->timezone('Africa/Lagos')->format('j M Y') }}</div>
            @if ($invoice->due_date)<div class="small">Due {{ $invoice->due_date->format('j M Y') }}</div>@endif
        </div>
    </div>

    <div class="to">
        <div class="small">Billed to</div>
        <strong>{{ $invoice->customer_name }}</strong>
        <div class="small">{{ collect([$invoice->customer_address, $invoice->customer_phone, $invoice->customer_email])->filter()->implode(' · ') }}</div>
    </div>

    <table>
        <thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead>
        <tbody>
        @foreach ($items as $item)
            <tr><td>{{ $item->description }}</td><td class="r">{{ $item->quantity }}</td><td class="r">{{ $money($item->unit_price) }}</td><td class="r">{{ $money($item->total) }}</td></tr>
        @endforeach
        </tbody>
    </table>

    <div class="totals">
        <div><span>Subtotal</span><span>{{ $money($invoice->subtotal) }}</span></div>
        @if ($invoice->discount > 0)<div><span>Discount</span><span>-{{ $money($invoice->discount) }}</span></div>@endif
        @if ($invoice->vat_rate_bp > 0)<div><span>VAT ({{ rtrim(rtrim(number_format($invoice->vat_rate_bp / 100, 2), '0'), '.') }}%)</span><span>{{ $money($invoice->vat_amount) }}</span></div>@endif
        <div><span>Total</span><span>{{ $money($invoice->total) }}</span></div>
        @if ($invoice->paid_total > 0)<div><span>Paid</span><span>-{{ $money($invoice->paid_total) }}</span></div>@endif
        @if ($invoice->status !== 'VOID')<div class="due"><span>{{ $invoice->balance() === 0 ? 'Fully paid' : 'Balance due' }}</span><span>{{ $money($invoice->balance()) }}</span></div>@endif
    </div>

    @if ($invoice->status === 'SENT' && $invoice->balance() > 0)
        @if ($settings?->account_number)
            <div class="box">
                <strong>Pay by bank transfer</strong>
                <div>{{ $settings->bank_name }} · {{ $settings->account_number }}</div>
                <div class="small">{{ $settings->account_name }}. Use {{ $invoice->number }} as the reference.</div>
            </div>
        @endif
        @if ($canPay)
            <form class="noprint" method="post" action="{{ route('invoice.pay', $invoice->token) }}">
                @if (! $invoice->customer_email)
                    <label class="small" for="email">Your email, for the payment receipt</label>
                    <input id="email" type="email" name="email" required autocomplete="email">
                @endif
                <button class="button" type="submit" style="margin-top:12px">Pay {{ $money($invoice->balance()) }} online</button>
            </form>
        @endif
    @endif

    @if ($invoice->note)<div class="box small">{{ $invoice->note }}</div>@endif
    @if ($settings?->terms)<div class="small" style="margin-top:16px">{{ $settings->terms }}</div>@endif

    <button class="button outline noprint" id="print" type="button">Print or save as PDF</button>
</div>
<script>{!! $printJs !!}</script>
</body>
</html>
