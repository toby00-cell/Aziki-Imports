@extends('store.layout')

@php
    $price = \App\Support\Money::format((int) $chosen->price, $currency);
    $picked = collect([$chosen->colour, $chosen->size])->filter()->implode(', ');
    $link = fn ($variant) => route('store.product', ['store' => $site->slug, 'listing' => $item->slug, 'v' => $variant->id] + $keep);
    $message = ($stock['available'] ? "Hello, I want to order: " : "Hello, please tell me when this is back: ")
        .$item->name.($picked ? " ({$picked})" : '')." at {$price}\n".route('store.product', ['store' => $site->slug, 'listing' => $item->slug, 'v' => $chosen->id]);
    $conditions = ['NEW' => 'New', 'UK_USED' => 'UK used', 'USED' => 'Used', 'REFURBISHED' => 'Refurbished'];
@endphp

@section('title', $item->name.' · '.$site->name)
@section('description', $price.($item->description ? ' · '.\Illuminate\Support\Str::limit($item->description, 140) : ''))
@if ($photos->isNotEmpty())
    @section('image', \App\Support\Photos::url($photos->first()->path))
@endif

@section('content')
    <p><a href="{{ route('store.home', ['store' => $site->slug] + $keep) }}">Shop</a> / <a href="{{ route('store.home', ['store' => $site->slug, 'category' => $item->category] + $keep) }}">{{ $item->category }}</a></p>

    <div class="product">
        <div class="gallery">
            @forelse ($photos as $photo)
                <div class="shot"><img src="{{ \App\Support\Photos::url($photo->path) }}" alt="{{ $item->name }}, photo {{ $loop->iteration }}" width="{{ $photo->width }}" height="{{ $photo->height }}"></div>
            @empty
                <div class="shot"><span class="letter" aria-hidden="true">{{ mb_strtoupper(mb_substr($item->name, 0, 1)) }}</span></div>
            @endforelse
        </div>

        <div class="info">
            <h1>{{ $item->name }}</h1>
            <div class="price">{{ $price }}</div>

            @if ($item->item_condition || $item->warranty)
                <div class="small">{{ collect([$conditions[$item->item_condition ?? ''] ?? null, $item->warranty])->filter()->implode(' · ') }}</div>
            @endif

            @if ($colours->isNotEmpty())
                <div>{{ $theme['colour_label'] }}: <strong>{{ $chosen->colour }}</strong></div>
                <div class="options">
                    @foreach ($colours as $name => $variant)
                        <a @class(['option', 'on' => $chosen->colour === $variant->colour]) href="{{ $link($variant) }}" @if ($chosen->colour === $variant->colour) aria-current="true" @endif>
                            @if ($variant->colour_hex)
                                <span class="dot" style="background: {{ $variant->colour_hex }}"></span>
                            @endif
                            {{ $name }}
                        </a>
                    @endforeach
                </div>
            @endif

            @if ($sizes->isNotEmpty())
                <div>{{ $theme['size_label'] }}</div>
                <div class="options">
                    @foreach ($sizes as $variant)
                        @php
                            $has = \App\Support\Storefront::availability($item, $variant->units)['available'];
                        @endphp
                        <a @class(['option', 'on' => $chosen->id === $variant->id, 'out' => ! $has]) href="{{ $link($variant) }}" @if ($chosen->id === $variant->id) aria-current="true" @endif>{{ $variant->size }}</a>
                    @endforeach
                </div>
            @endif

            <div @class(['state', 'low' => $stock['low'], 'none' => ! $stock['available']])>{{ $stock['text'] }}</div>

            @php
                $ordering = $canOrder && $stock['available'];
            @endphp
            @if ($ordering || $site->chat)
                <div class="buy">
                    @if ($ordering)
                        @if ($site->chat)
                            <a class="button outline" style="flex: 0 0 auto" href="https://wa.me/{{ $site->chat }}?text={{ rawurlencode($message) }}" rel="noopener noreferrer">WhatsApp</a>
                        @endif
                        <form style="flex: 1; display: flex" method="post" action="{{ route('store.cart.change', $site->slug) }}">
                            <input type="hidden" name="back" value="{{ request()->getRequestUri() }}">
                            <button class="button" type="submit" name="product" value="{{ $chosen->id }}">Add to bag</button>
                        </form>
                    @else
                        <a class="button" href="https://wa.me/{{ $site->chat }}?text={{ rawurlencode($message) }}" rel="noopener noreferrer">{{ $stock['available'] ? 'Order on WhatsApp' : 'Ask when it is back' }}</a>
                    @endif
                </div>
            @endif

            @if ($item->description)
                <div class="block">{{ $item->description }}</div>
            @endif
            @if ($item->details)
                <div class="block">{{ $item->details }}</div>
            @endif
        </div>
    </div>
@endsection
