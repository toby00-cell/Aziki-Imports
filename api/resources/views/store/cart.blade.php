@extends('store.layout')

@section('title', 'Your bag · '.$site->name)

@php
    $money = fn ($kobo) => \App\Support\Money::format((int) $kobo, $currency);
    $methods = $online || $onDelivery;
    $delivery = $input['delivery'] ?? ($site->pickup_enabled ? 'pickup' : $areas->first()?->id);
    $payment = $input['payment'] ?? ($online ? 'ONLINE' : 'ON_DELIVERY');
@endphp

@section('content')
    <div class="sheet">
        <h1>Your bag</h1>

        @foreach ($problems as $problem)
            <p class="flash problem" role="alert">{{ $problem }}</p>
        @endforeach

        @if (! $lines)
            <p>Your bag is empty.</p>
            <a class="button wide" href="{{ route('store.home', $site->slug) }}">Continue shopping</a>
        @else
            @foreach ($lines as $line)
                <div class="line">
                    <div class="shot">
                        @if ($line->photo)
                            <img src="{{ \App\Support\Photos::url($line->photo->path) }}" alt="">
                        @else
                            <span class="letter" aria-hidden="true">{{ mb_strtoupper(mb_substr($line->listing->name, 0, 1)) }}</span>
                        @endif
                    </div>
                    <div class="line-body">
                        <div class="between"><span>{{ $line->listing->name }}</span><strong>{{ $money($line->total) }}</strong></div>
                        @if ($line->options)
                            <div class="small">{{ $line->options }}</div>
                        @endif
                        @if (! $line->enough)
                            <div class="state none">{{ $line->units ? "Only {$line->units} left. Change the quantity." : 'Sold out. Remove it to continue.' }}</div>
                        @endif
                        @if ($canOrder)
                            <div class="row">
                                <form class="row" method="post" action="{{ route('store.cart.change', $site->slug) }}">
                                    <input type="hidden" name="do" value="set">
                                    <input type="hidden" name="product" value="{{ $line->id }}">
                                    <input class="qty" type="number" name="quantity" min="1" max="50" value="{{ $line->quantity }}" aria-label="Quantity of {{ $line->listing->name }}">
                                    <button class="button outline" type="submit">Update</button>
                                </form>
                                <form method="post" action="{{ route('store.cart.change', $site->slug) }}">
                                    <input type="hidden" name="do" value="set">
                                    <input type="hidden" name="product" value="{{ $line->id }}">
                                    <input type="hidden" name="quantity" value="0">
                                    <button class="button outline" type="submit">Remove</button>
                                </form>
                            </div>
                        @endif
                    </div>
                </div>
            @endforeach

            <div class="between price"><span>Subtotal</span><span>{{ $money($subtotal) }}</span></div>

            @if ($canOrder && $methods)
                <form class="sheet" method="post" action="{{ route('store.checkout', $site->slug) }}">
                    <input type="hidden" name="key" value="{{ $clientKey }}">
                    <h2>Your details</h2>
                    <label class="field">Full name
                        <input name="name" required maxlength="120" autocomplete="name" value="{{ $input['name'] ?? '' }}">
                    </label>
                    <label class="field">Phone number
                        <input name="phone" type="tel" required maxlength="20" autocomplete="tel" value="{{ $input['phone'] ?? '' }}">
                    </label>
                    <label class="field">{{ $online ? 'Email (needed to pay online)' : 'Email (optional)' }}
                        <input name="email" type="email" maxlength="200" autocomplete="email" value="{{ $input['email'] ?? '' }}">
                    </label>

                    <fieldset>
                        <legend>Delivery</legend>
                        @if ($site->pickup_enabled)
                            <label class="choice"><input type="radio" name="delivery" value="pickup" @checked($delivery === 'pickup')><span>Pick up from the shop</span><strong>Free</strong></label>
                        @endif
                        @foreach ($areas as $area)
                            <label class="choice"><input type="radio" name="delivery" value="{{ $area->id }}" @checked($delivery === $area->id)><span>{{ $area->name }}</span><strong>{{ $money($area->fee) }}</strong></label>
                        @endforeach
                    </fieldset>
                    @if ($areas->isNotEmpty())
                        <label class="field">Delivery address (not needed for pick-up)
                            <textarea name="address" rows="2" maxlength="500" autocomplete="street-address">{{ $input['address'] ?? '' }}</textarea>
                        </label>
                    @endif
                    <label class="field">Note to the shop (optional)
                        <textarea name="note" rows="2" maxlength="500">{{ $input['note'] ?? '' }}</textarea>
                    </label>

                    <fieldset>
                        <legend>Payment</legend>
                        @if ($online)
                            <label class="choice"><input type="radio" name="payment" value="ONLINE" @checked($payment === 'ONLINE')><span>Pay now by card or transfer (Paystack)</span></label>
                        @endif
                        @if ($onDelivery)
                            <label class="choice"><input type="radio" name="payment" value="ON_DELIVERY" @checked($payment === 'ON_DELIVERY')><span>Pay on delivery or pick-up</span></label>
                        @endif
                    </fieldset>

                    <div class="small">The delivery fee is added to your total.</div>
                    <button class="button wide" type="submit">Place order</button>
                </form>
            @endif

            @if ($site->chat)
                <a class="button outline wide" href="https://wa.me/{{ $site->chat }}?text={{ rawurlencode($whatsappText) }}" rel="noopener noreferrer">Send this order on WhatsApp</a>
            @endif
        @endif
    </div>
@endsection
