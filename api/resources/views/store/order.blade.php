@extends('store.layout')

@section('title', 'Order '.$order->number.' · '.$site->name)

@php
    $money = fn ($kobo) => \App\Support\Money::format((int) $kobo, $currency);
    $online = $order->payment_method === 'ONLINE';
    [$headline, $detail] = match (true) {
        $order->cancelled_at !== null => ['Order cancelled', $order->isPaid() ? 'You paid for this order. Contact the shop about your refund.' : 'Nothing more is needed.'],
        $order->fulfillment_status === 'COMPLETED' => ['Order completed', 'Thank you for shopping with us.'],
        $order->fulfillment_status === 'READY' => [$order->delivery_type === 'PICKUP' ? 'Ready for pick-up' : 'Ready for delivery', 'The shop will be in touch.'],
        $order->fulfillment_status === 'PREPARING' => ['Being prepared', 'The shop is working on your order.'],
        $order->isPaid() => ['Payment received', $order->stock_issue ? 'The shop will contact you about one of the items.' : 'The shop has your order.'],
        $online && $order->holdsStock() => ['Waiting for payment', 'Your items are held until '.$order->reserved_until->timezone('Africa/Lagos')->format('g:i a').'. If you have just paid, reload this page in a moment.'],
        $online => ['Payment not received', 'The items are no longer held. Place a new order, or contact the shop if money left your account.'],
        $order->holdsStock() => ['Order sent', 'The shop will confirm it. Pay on delivery or pick-up.'],
        default => ['Not yet confirmed', 'The shop has not confirmed this order in time. Please contact them.'],
    };
    $message = "Hello, this is about my order {$order->number} ({$money($order->total)}).";
@endphp

@section('content')
    <div class="sheet">
        <h1>{{ $headline }}</h1>
        <div>{{ $detail }}</div>
        <div class="small">Order {{ $order->number }}. Keep this page's link to check on it.</div>

        @foreach ($items as $item)
            <div class="between"><span>{{ $item->quantity }} × {{ $item->name }}</span><span>{{ $money($item->price * $item->quantity) }}</span></div>
        @endforeach
        <div class="between block"><span>{{ $order->delivery_type === 'PICKUP' ? 'Pick-up' : 'Delivery: '.$order->delivery_area }}</span><span>{{ $order->delivery_fee ? $money($order->delivery_fee) : 'Free' }}</span></div>
        <div class="between price"><span>Total</span><span>{{ $money($order->total) }}</span></div>
        @if ($order->address)
            <div class="small">To: {{ $order->customer_name }}, {{ $order->address }}</div>
        @endif

        @if ($canPay)
            <form method="post" action="{{ route('store.pay', [$site->slug, $order->token]) }}">
                <button class="button wide" type="submit">Pay {{ $money($order->total) }}</button>
            </form>
        @endif
        @if ($site->chat)
            <a class="button outline wide" href="https://wa.me/{{ $site->chat }}?text={{ rawurlencode($message) }}" rel="noopener noreferrer">Message the shop on WhatsApp</a>
        @endif
        <a class="button outline wide" href="{{ route('store.home', $site->slug) }}">Back to the shop</a>
    </div>
@endsection
