@extends('store.layout')

@section('content')
    @php
        $id = $theme['id'];
        $home = $search === '' && $category === '';
        $photoUrl = $site->banner_path ? \App\Support\Photos::url($site->banner_path) : null;
        $split = in_array($id, ['FASHION', 'HOME'], true) && $photoUrl && $site->banner_title;
        $conditions = ['NEW' => 'New', 'UK_USED' => 'UK used', 'USED' => 'Used', 'REFURBISHED' => 'Refurbished'];
        $shopLink = fn (array $extra = []) => route('store.home', ['store' => $site->slug] + $extra + $keep);
    @endphp
    <div class="front">
        @if ($id === 'MARKET' && $categories->isNotEmpty())
            <aside class="side" aria-label="Categories">
                <strong>Shop by category</strong>
                <a @class(['on' => $category === '' && $search === '']) href="{{ $shopLink() }}">All products</a>
                @foreach ($categories as $name)
                    <a @class(['on' => $category === $name]) href="{{ $shopLink(['category' => $name]) }}">{{ $name }}</a>
                @endforeach
                @if ($site->chat)
                    <span class="bulk">Buying in bulk? <a href="https://wa.me/{{ $site->chat }}" rel="noopener noreferrer">Ask for a price on WhatsApp</a></span>
                @endif
            </aside>
        @endif
        @if ($id === 'COUNTER')
            <aside class="how">
                <h2>How to order</h2>
                <p>Add what you want to your bag, then check out.</p>
                @if ($site->hours)<p><strong>Open</strong><br>{{ $site->hours }}</p>@endif
                @if ($site->delivery_info)<p><strong>Delivery</strong><br>{{ $site->delivery_info }}</p>@endif
                @if ($site->phone)<p><strong>Call</strong><br>{{ $site->phone }}</p>@endif
            </aside>
        @endif
        <div class="front-main">
    @if ($home && ($photoUrl || $site->banner_title))
        <div @class(['hero', 'split' => $split])>
            @if ($photoUrl && ! $split)
                <img class="banner-photo" src="{{ $photoUrl }}" alt="">
            @endif
            @if ($site->banner_title)
                <section class="banner">
                    <h1>{{ $site->banner_title }}</h1>
                    @if ($site->banner_text)
                        <p>{{ $site->banner_text }}</p>
                    @endif
                    @if (in_array($id, ['MARKET', 'BEAUTY', 'HOME'], true))
                        <div class="hero-cta">
                            <a class="button" href="#shop">Shop now</a>
                            @if ($site->chat && $id === 'BEAUTY')
                                <a class="button outline" href="https://wa.me/{{ $site->chat }}" rel="noopener noreferrer">Ask us on WhatsApp</a>
                            @endif
                        </div>
                    @endif
                </section>
            @endif
            @if ($split)
                <img class="banner-photo" src="{{ $photoUrl }}" alt="">
            @endif
        </div>
    @endif

    @if ($categories->isNotEmpty())
        <nav class="chips" aria-label="Categories">
            <a @class(['chip', 'on' => $category === '' && $search === '']) data-initial="★" href="{{ $shopLink() }}">All</a>
            @foreach ($categories as $name)
                <a @class(['chip', 'on' => $category === $name]) data-initial="{{ mb_strtoupper(mb_substr($name, 0, 1)) }}" href="{{ $shopLink(['category' => $name]) }}">{{ $name }}</a>
            @endforeach
        </nav>
    @endif

    <h2 id="shop">{{ $search !== '' ? 'Results for "'.$search.'"' : ($category !== '' ? $category : $theme['heading']) }}</h2>

    <div @class(['grid', 'list' => $theme['layout'] === 'list'])>
        @forelse ($listings as $item)
            @php
                $options = $variants->get($item->id) ?? collect();
                $prices = $options->pluck('price')->map(fn ($p) => (int) $p);
                $stock = \App\Support\Storefront::availability($item, (int) $options->sum('units'));
                $photo = ($photos->get($item->id) ?? collect())->first();
                $sizes = $options->pluck('size')->filter()->unique()->values();
                $colourCount = $options->pluck('colour')->filter()->unique()->count();
            @endphp
            <article class="card">
            <a class="card-link" href="{{ route('store.product', ['store' => $site->slug, 'listing' => $item->slug] + $keep) }}">
                <span class="shot">
                    @if ($photo)
                        <img src="{{ \App\Support\Photos::url($photo->path) }}" alt="" loading="lazy" width="{{ $photo->width }}" height="{{ $photo->height }}">
                    @else
                        <span class="letter" aria-hidden="true">{{ mb_strtoupper(mb_substr($item->name, 0, 1)) }}</span>
                    @endif
                </span>
                <span class="card-text">
                    <span class="name">{{ $item->name }}</span><br>
                    <span class="price">{{ $prices->min() !== $prices->max() ? 'From ' : '' }}{{ \App\Support\Money::format((int) $prices->min(), $currency) }}</span><br>
                    @if ($sizes->isNotEmpty() || $colourCount > 1)
                        <span class="small">{{ $sizes->take(6)->implode(' · ') }}{{ $sizes->count() > 6 ? ' …' : '' }}{{ $colourCount > 1 ? ($sizes->isNotEmpty() ? ' · ' : '').$colourCount.' '.\Illuminate\Support\Str::plural(mb_strtolower($theme['colour_label']), $colourCount) : '' }}</span><br>
                    @endif
                    @php
                        $swatches = $options->pluck('colour_hex')->filter()->unique()->take(5);
                    @endphp
                    @if ($swatches->isNotEmpty())
                        <span class="dots" aria-hidden="true">@foreach ($swatches as $hex)<i style="background: {{ $hex }}"></i>@endforeach</span>
                    @endif
                    @if ($item->item_condition || $item->warranty)
                        <span class="spec">{{ collect([$conditions[$item->item_condition ?? ''] ?? null, $item->warranty])->filter()->implode(' · ') }}</span>
                    @endif
                    <span @class(['state', 'low' => $stock['low'], 'none' => ! $stock['available']])>{{ $stock['text'] }}</span>
                </span>
            </a>
            @if ($canOrder && $stock['available'])
                @if ($options->count() === 1)
                    <form class="add" method="post" action="{{ route('store.cart.change', $site->slug) }}">
                        <input type="hidden" name="back" value="{{ request()->getRequestUri() }}">
                        <button class="button outline" type="submit" name="product" value="{{ $options->first()->id }}">Add to bag</button>
                    </form>
                @else
                    <details class="quick">
                        <summary>{{ $id === 'BEAUTY' ? 'Choose shade' : 'Quick add' }}</summary>
                        <form method="post" action="{{ route('store.cart.change', $site->slug) }}">
                            <input type="hidden" name="back" value="{{ request()->getRequestUri() }}">
                            <div class="options">
                                @foreach ($options as $variant)
                                    @php
                                        $has = \App\Support\Storefront::availability($item, $variant->units)['available'];
                                    @endphp
                                    <button @class(['option', 'out' => ! $has]) type="submit" name="product" value="{{ $variant->id }}" @disabled(! $has)>{{ collect([$variant->colour, $variant->size])->filter()->implode(' ') ?: 'Add' }}</button>
                                @endforeach
                            </div>
                        </form>
                    </details>
                @endif
            @endif
            </article>
        @empty
            <p>Nothing found. Try another search or category.</p>
        @endforelse
    </div>

    @if ($listings->hasPages())
        <nav class="pages" aria-label="Pages">
            @if (! $listings->onFirstPage())
                <a class="button outline" href="{{ $listings->previousPageUrl() }}">Previous</a>
            @endif
            @if ($listings->hasMorePages())
                <a class="button" href="{{ $listings->nextPageUrl() }}">Next</a>
            @endif
        </nav>
    @endif
        </div>
    </div>
@endsection
