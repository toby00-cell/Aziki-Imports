@extends('store.layout')

@section('content')
    @if ($search === '' && $category === '')
        @if ($site->banner_path)
            <img class="banner-photo" src="{{ \App\Support\Photos::url($site->banner_path) }}" alt="">
        @endif
        @if ($site->banner_title)
            <section class="banner">
                <h1>{{ $site->banner_title }}</h1>
                @if ($site->banner_text)
                    <p>{{ $site->banner_text }}</p>
                @endif
            </section>
        @endif
    @endif

    @if ($categories->isNotEmpty())
        <nav class="chips" aria-label="Categories">
            <a @class(['chip', 'on' => $category === '' && $search === '']) href="{{ route('store.home', ['store' => $site->slug] + $keep) }}">All</a>
            @foreach ($categories as $name)
                <a @class(['chip', 'on' => $category === $name]) href="{{ route('store.home', ['store' => $site->slug, 'category' => $name] + $keep) }}">{{ $name }}</a>
            @endforeach
        </nav>
    @endif

    <h2>{{ $search !== '' ? 'Results for "'.$search.'"' : ($category !== '' ? $category : $theme['heading']) }}</h2>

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
                        <summary>Quick add</summary>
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
@endsection
