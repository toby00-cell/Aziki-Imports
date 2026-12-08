<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>@yield('title', $site->name)</title>
    <meta name="description" content="@yield('description', $site->banner_text ?: $site->name)">
    @if ($isPreview || $keep || ! empty($private))
        <meta name="robots" content="noindex">
    @endif
    <meta property="og:title" content="@yield('title', $site->name)">
    <meta property="og:description" content="@yield('description', $site->banner_text ?: $site->name)">
    @hasSection('image')
        <meta property="og:image" content="@yield('image')">
    @endif
    <link rel="stylesheet" href="{{ $theme['font_url'] }}">
    <style>
        :root {
            --accent: {{ $accent }};
            --bg: {{ $theme['background'] }};
            --ink: {{ $theme['ink'] }};
            --surface: {{ $theme['surface'] }};
            --muted: {{ $theme['muted'] }};
            --radius: {{ (int) $theme['radius'] }}px;
            --ratio: {{ $theme['ratio'] }};
            --heading: "{!! e($theme['heading_font']) !!}", serif;
            --body: "{!! e($theme['body_font']) !!}", sans-serif;
        }
        * { box-sizing: border-box; }
        body { margin: 0; font-family: var(--body); background: var(--bg); color: var(--ink); line-height: 1.5; }
        a { color: inherit; text-decoration: none; }
        img { display: block; max-width: 100%; }
        h1, h2, .brand { font-family: var(--heading); line-height: 1.2; margin: 0; }
        .wrap { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 16px; }
        .notice { background: var(--ink); color: #fff; text-align: center; font-size: 13px; padding: 9px 16px; }
        header.wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; padding-top: 12px; padding-bottom: 12px; }
        .brand { flex: 1; min-width: 0; font-size: 20px; font-weight: 700; display: flex; align-items: center; gap: 10px; overflow-wrap: anywhere; }
        .brand img { width: 40px; height: 40px; flex: none; object-fit: cover; border-radius: 50%; }
        .search { order: 2; flex: 0 0 100%; min-width: 0; display: flex; gap: 8px; }
        .search input { flex: 1; width: 0; min-width: 0; height: 46px; padding: 0 18px; border: 1px solid #c9c9c9; border-radius: var(--radius); font: inherit; font-size: 16px; }
        .wa { order: 1; }
        @media (min-width: 760px) {
            header.wrap { gap: 24px; padding-top: 18px; padding-bottom: 18px; }
            .brand { flex: 0 1 auto; font-size: 25px; }
            .search { order: 1; flex: 1 1 0; }
            .wa { order: 2; }
            .basket { order: 3; }
        }
        .basket { order: 1; }
        @media (max-width: 759px) { .wa.crowded { display: none; } }
        .button { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 22px; border: 1px solid var(--accent); border-radius: var(--radius); background: var(--accent); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
        .button.outline { background: #fff; color: var(--accent); }
        .banner { background: var(--accent); color: #fff; border-radius: var(--radius); padding: 28px 24px; margin-bottom: 8px; overflow: hidden; }
        .banner h1 { font-size: clamp(26px, 5vw, 46px); }
        .banner p { margin: 8px 0 0; }
        .banner-photo { width: 100%; max-height: 420px; object-fit: cover; border-radius: var(--radius); margin-bottom: 8px; }
        .chips { display: flex; gap: 8px; overflow-x: auto; padding: 12px 0; white-space: nowrap; }
        .chip { display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: var(--radius); background: var(--surface); font-size: 14px; }
        .chip.on { background: var(--ink); color: #fff; }
        .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 12px; padding: 12px 0 32px; }
        .grid.list { grid-template-columns: minmax(0, 1fr); max-width: 760px; }
        @media (min-width: 760px) { .grid { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); } .grid.list { grid-template-columns: minmax(0, 1fr); } }
        .card { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
        .card-link { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .card-text { min-width: 0; overflow-wrap: anywhere; }
        .list .card { background: var(--surface); border-radius: var(--radius); padding: 12px; }
        .list .card-link { flex-direction: row; gap: 14px; align-items: center; }
        .list .shot { width: 96px; flex: none; }
        .quick summary { display: flex; align-items: center; justify-content: center; min-height: 44px; border: 1px solid var(--ink); border-radius: var(--radius); background: #fff; color: var(--ink); font-size: 14px; font-weight: 600; cursor: pointer; list-style: none; }
        .quick summary::-webkit-details-marker { display: none; }
        .quick[open] summary { background: var(--ink); color: #fff; }
        .quick .options { padding-top: 10px; gap: 8px; }
        .add { display: block; margin-top: auto; }
        .add .button { width: 100%; min-height: 44px; }
        button.option { font: inherit; cursor: pointer; }
        button.option:disabled { cursor: default; }
        .flash { background: var(--surface); border: 1px solid var(--accent); border-radius: var(--radius); padding: 12px 16px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; }
        .problem { border-color: #8a3b12; color: #8a3b12; display: block; }
        .sheet { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; padding-bottom: 32px; }
        .line { display: flex; gap: 12px; border-bottom: 1px solid rgba(0, 0, 0, .1); padding-bottom: 14px; }
        .line .shot { width: 76px; flex: none; aspect-ratio: 1 / 1; }
        .line-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; overflow-wrap: anywhere; }
        .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        .between { display: flex; justify-content: space-between; gap: 12px; }
        .field { display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 600; }
        .field input, .field textarea, .qty { width: 100%; min-height: 48px; padding: 10px 14px; border: 1px solid #b9b9b9; border-radius: 10px; font: inherit; font-size: 16px; font-weight: 400; background: #fff; color: #111; }
        .qty { width: 84px; }
        fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
        legend { font-weight: 600; margin-bottom: 8px; }
        .choice { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 10px 14px; border: 1px solid #b9b9b9; border-radius: 10px; background: #fff; color: #111; }
        .choice input { width: 20px; height: 20px; flex: none; accent-color: var(--accent); }
        .choice span { flex: 1; }
        .wide { width: 100%; min-height: 52px; padding-top: 8px; padding-bottom: 8px; text-align: center; }
        .sheet .sheet { width: 100%; padding-bottom: 0; }
        .between > strong, .between > span:last-child { white-space: nowrap; }
        .block.between > span:first-child { min-width: 0; }
        .line .button { padding: 0 14px; }
        .line .qty { width: 72px; }
        .shot { aspect-ratio: var(--ratio); background: var(--surface); border-radius: var(--radius); overflow: hidden; display: flex; align-items: center; justify-content: center; }
        .list .shot, .grid .shot { border: 1px solid rgba(0, 0, 0, .06); }
        .shot img { width: 100%; height: 100%; object-fit: cover; }
        .letter { font-family: var(--heading); font-size: 40px; color: var(--muted); }
        .name { font-size: 15px; overflow-wrap: anywhere; }
        .price { font-weight: 700; font-size: 17px; }
        .small { font-size: 13px; color: var(--muted); }
        .state { font-size: 13px; font-weight: 600; color: var(--accent); }
        .state.low, .state.none { color: #8a3b12; }
        .product { display: grid; gap: 20px; padding-bottom: 24px; }
        @media (min-width: 860px) { .product { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); } }
        .gallery { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; }
        .gallery .shot { flex: 0 0 100%; scroll-snap-align: start; max-height: 70vh; }
        .gallery img { object-fit: contain; }
        .info { display: flex; flex-direction: column; gap: 14px; }
        .options { display: flex; flex-wrap: wrap; gap: 10px; }
        .option { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-width: 52px; min-height: 46px; padding: 0 14px; border: 1px solid var(--ink); border-radius: var(--radius); background: #fff; color: var(--ink); }
        .option.on { background: var(--ink); color: #fff; }
        .option.out { border-style: dashed; color: #6b6b6b; text-decoration: line-through; }
        .option.out.on { color: #fff; }
        .dot { width: 18px; height: 18px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, .25); }
        .block { border-top: 1px solid rgba(0, 0, 0, .1); padding-top: 14px; white-space: pre-line; overflow-wrap: anywhere; }
        .buy { display: flex; gap: 10px; }
        .buy .button { flex: 1; min-height: 52px; }
        @media (max-width: 759px) {
            .banner { padding: 20px; }
            .banner h1 { font-size: 24px; }
            .gallery .shot { aspect-ratio: auto; height: min(36vh, 380px); }
            .product { gap: 12px; }
            .info { gap: 10px; }
            .gallery .shot { margin: 0; }
            .product h1 { font-size: 24px; }
            /* The order button stays at the bottom of the screen. */
            .buy { position: fixed; left: 0; right: 0; bottom: 0; z-index: 2; background: var(--bg); border-top: 1px solid rgba(0, 0, 0, .1); padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); }
            body:has(.buy .button) footer { padding-bottom: 104px; }
        }
        .pages { display: flex; gap: 10px; padding-bottom: 32px; }
        footer { background: var(--ink); color: #fff; margin-top: 24px; padding: 28px 0; font-size: 14px; }
        footer .wrap { display: flex; flex-wrap: wrap; gap: 24px; }
        footer .wrap > div { flex: 1 1 220px; white-space: pre-line; overflow-wrap: anywhere; }
        .badge { display: inline-block; border: 1px solid rgba(255, 255, 255, .45); border-radius: 18px; padding: 7px 14px; font-size: 13px; }
    </style>
</head>
<body>
    @if ($isPreview)
        <div class="notice">Preview. Only people with this link can see the store until you publish it.</div>
    @elseif ($site->announcement)
        <div class="notice">{{ $site->announcement }}</div>
    @endif

    <header class="wrap">
        <a class="brand" href="{{ route('store.home', ['store' => $site->slug] + $keep) }}">
            @if ($site->logo_path)
                <img src="{{ \App\Support\Photos::url($site->logo_path) }}" alt="">
            @endif
            {{ $site->name }}
        </a>
        <form class="search" role="search" method="get" action="{{ route('store.home', $site->slug) }}">
            @foreach ($keep as $key => $value)
                <input type="hidden" name="{{ $key }}" value="{{ $value }}">
            @endforeach
            <input type="search" name="q" value="{{ $search ?? '' }}" aria-label="Search the shop" placeholder="Search the shop" maxlength="80">
            <button class="button" type="submit">Search</button>
        </form>
        @if ($site->chat)
            <a @class(['button', 'outline', 'wa', 'crowded' => $canOrder]) href="https://wa.me/{{ $site->chat }}" rel="noopener noreferrer">WhatsApp</a>
        @endif
        @if ($canOrder)
            <a class="button basket" href="{{ route('store.cart', $site->slug) }}">Bag ({{ $bag }})</a>
        @endif
    </header>

    <main class="wrap">
        @if (! empty($notice))
            <p class="flash" role="status">{{ $notice }}
                @if ($canOrder && ! request()->routeIs('store.cart'))
                    <a href="{{ route('store.cart', $site->slug) }}"><strong>View bag</strong></a>
                @endif
            </p>
        @endif
        @yield('content')
    </main>

    <footer>
        <div class="wrap">
            <div><strong>{{ $site->name }}</strong>
{{ collect([$site->address, $site->hours, $site->phone])->filter()->implode("\n") }}</div>
            @if ($site->delivery_info)
                <div><strong>Delivery</strong>
{{ $site->delivery_info }}</div>
            @endif
            @if ($site->returns_info)
                <div><strong>Returns</strong>
{{ $site->returns_info }}</div>
            @endif
            @if ($badge ?? true)
                <div><span class="badge">Store made with StockWise</span></div>
            @endif
        </div>
    </footer>
</body>
</html>
