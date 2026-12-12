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

        /* Template looks. Each one is switched on by the class on the body. */
        .mark, .tagline, .side, .how, .dots { display: none; }
        .brand-text { display: flex; flex-direction: column; min-width: 0; }
        .tagline { font-family: var(--body); font-size: 13px; font-weight: 400; opacity: .85; line-height: 1.3; }
        .front { display: block; }
        .front-main { min-width: 0; }
        .hero { display: block; margin-bottom: 8px; }
        .hero .banner { margin-bottom: 0; }
        .hero .banner-photo { margin-bottom: 0; }
        .hero-cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
        .hero-cta .button { min-height: 44px; }
        .spec { display: none; }
        .section-title { font-size: 22px; margin: 6px 0 2px; }

        /* Market: a busy shop front with a category list on the side. */
        .t-MARKET .notice { background: #0b3d26; }
        .t-MARKET .banner { border-radius: 14px; padding: 36px 28px; }
        .t-MARKET .banner .button { background: #fff; color: var(--accent); border-color: #fff; }
        .t-MARKET .name { font-weight: 600; }
        .t-MARKET .state { padding: 2px 8px; border-radius: 99px; background: #e4f1ea; display: inline-block; }
        .t-MARKET .state.low { background: #fbe9d9; }
        .t-MARKET .state.none { background: #eee; color: #55524c; }
        .t-MARKET .bulk { display: block; margin-top: 18px; padding: 14px 16px; border-radius: var(--radius); background: var(--surface); font-size: 14px; }
        .t-MARKET .bulk a { color: var(--accent); font-weight: 700; }
        @media (min-width: 900px) {
            .t-MARKET .front { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 28px; align-items: start; }
            .t-MARKET .side { display: block; position: sticky; top: 16px; padding-top: 12px; }
            .t-MARKET .side strong { display: block; margin-bottom: 8px; font-size: 14px; }
            .t-MARKET .side a { display: block; padding: 9px 12px; border-radius: var(--radius); font-size: 14px; }
            .t-MARKET .side a.on { background: var(--accent); color: #fff; font-weight: 600; }
            .t-MARKET .chips { display: none; }
        }

        /* Fashion: calm, tall pictures, round shapes. */
        .t-FASHION .search input, .t-FASHION .button, .t-FASHION .chip, .t-FASHION .quick summary, .t-FASHION .option { border-radius: 99px; }
        .t-FASHION h1, .t-FASHION h2 { font-weight: 500; }
        .t-FASHION .chip { background: #fff; border: 1px solid #d7d4da; }
        .t-FASHION .chip.on { border-color: var(--ink); }
        .t-FASHION .card { gap: 10px; }
        .t-FASHION .card .name { font-size: 14px; }
        .t-FASHION .dots { display: flex; gap: 5px; margin: 4px 0 2px; }
        .t-FASHION .dots i, .t-BEAUTY .dots i, .t-HOME .dots i { width: 13px; height: 13px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, .2); display: block; }
        .t-FASHION .hero.split { display: grid; gap: 0; border-radius: 28px; overflow: hidden; background: var(--accent); }
        .t-FASHION .hero.split .banner { border-radius: 0; padding: 36px 28px; display: flex; flex-direction: column; justify-content: center; }
        .t-FASHION .hero.split .banner-photo { border-radius: 0; max-height: none; height: 100%; min-height: 260px; }
        @media (min-width: 860px) { .t-FASHION .hero.split { grid-template-columns: 1fr 1fr; } .t-FASHION .hero.split .banner { padding: 56px 48px; } }
        footer .wrap > div { align-self: start; }

        /* Counter: one clear list to order from, with the shop's hours up top. */
        .t-COUNTER .top { background: var(--accent); color: #fff; margin-bottom: 14px; }
        .t-COUNTER .mark { display: flex; width: 44px; height: 44px; flex: none; align-items: center; justify-content: center; border-radius: 50%; background: #fff; color: var(--accent); font-size: 20px; }
        .t-COUNTER .brand { font-size: 24px; font-weight: 800; }
        .t-COUNTER .tagline { display: block; }
        .t-COUNTER .button.outline { border-color: #fff; background: transparent; color: #fff; }
        .t-COUNTER .top .button:not(.outline) { background: #fff; color: var(--accent); border-color: #fff; }
        .t-COUNTER .search input { border: 0; }
        .t-COUNTER .banner { background: #fff; color: var(--ink); border-left: 6px solid var(--accent); }
        .t-COUNTER .grid.list { max-width: none; }
        .t-COUNTER .list .card { border: 1px solid rgba(0, 0, 0, .06); }
        .t-COUNTER .list .card-link { flex: 1; }
        .t-COUNTER .list .card { flex-direction: row; align-items: center; gap: 12px; }
        .t-COUNTER .list .add, .t-COUNTER .list .quick { flex: none; width: 112px; margin-top: 0; }
        .t-COUNTER .list .quick[open] { width: 100%; }
        .t-COUNTER .list .card:has(.quick[open]) { flex-wrap: wrap; }
        .t-COUNTER .how { border-radius: var(--radius); background: #fff; padding: 16px; font-size: 14px; border: 1px solid rgba(0, 0, 0, .06); }
        .t-COUNTER .how h2 { font-size: 18px; margin-bottom: 8px; }
        .t-COUNTER .how p { margin: 0 0 8px; white-space: pre-line; overflow-wrap: anywhere; }
        @media (min-width: 900px) {
            .t-COUNTER .front { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 28px; align-items: start; }
            .t-COUNTER .how { display: block; position: sticky; top: 16px; order: 2; margin-top: 12px; }
        }
        @media (max-width: 899px) { .t-COUNTER .how { display: block; margin-top: 12px; } }

        /* Gadgets: dark header, plain boxes, the facts that matter to a buyer. */
        .t-GADGETS .top { background: var(--ink); color: #fff; }
        .t-GADGETS .search input { border: 0; border-radius: 8px; }
        .t-GADGETS .button.outline { background: transparent; color: #fff; border-color: rgba(255, 255, 255, .5); }
        .t-GADGETS .chip { border-radius: 6px; background: #fff; border: 1px solid #d3d9df; }
        .t-GADGETS .chip.on { background: var(--accent); border-color: var(--accent); }
        .t-GADGETS .banner { background: var(--ink); border-radius: 12px; border-bottom: 4px solid var(--accent); }
        .t-GADGETS .card { background: #fff; border-radius: var(--radius); padding: 10px; border: 1px solid #e0e5ea; }
        .t-GADGETS .shot { background: #f4f6f8; }
        .t-GADGETS .spec { display: block; font-size: 12px; font-weight: 600; color: var(--muted); margin-top: 2px; }
        .t-GADGETS .price { font-family: var(--heading); }
        .t-GADGETS .quick summary { border-radius: 8px; }

        /* Beauty: soft pills, round category tiles. */
        .t-BEAUTY .top { padding: 10px 0 0; }
        .t-BEAUTY header.wrap { background: var(--surface); border-radius: 99px; padding: 10px 14px 10px 18px; width: calc(100% - 32px); max-width: 1168px; }
        .t-BEAUTY .search input { border: 0; border-radius: 99px; }
        .t-BEAUTY .button, .t-BEAUTY .quick summary, .t-BEAUTY .option { border-radius: 99px; }
        .t-BEAUTY .banner { background: var(--surface); color: var(--ink); border-radius: 28px; padding: 36px 28px; }
        .t-BEAUTY .banner .button.outline { background: transparent; border-color: var(--accent); color: var(--accent); }
        .t-BEAUTY .chips { gap: 16px; padding: 16px 0; }
        .t-BEAUTY .chip { flex-direction: column; justify-content: flex-start; min-height: 0; padding: 0; background: none; gap: 6px; font-size: 13px; text-align: center; min-width: 72px; }
        .t-BEAUTY .chip::before { content: attr(data-initial); display: flex; align-items: center; justify-content: center; width: 60px; height: 60px; border-radius: 50%; background: var(--surface); color: var(--accent); font-family: var(--heading); font-size: 24px; }
        .t-BEAUTY .chip.on::before { background: var(--accent); color: #fff; }
        .t-BEAUTY .chip.on { background: none; color: var(--ink); font-weight: 700; }
        .t-BEAUTY .card .shot { border-radius: 20px; }
        .t-BEAUTY .dots { display: flex; gap: 5px; margin: 4px 0 2px; }

        /* Home: roomy, quiet, square corners. */
        .t-HOME .top { border-bottom: 1px solid #dcdfd6; margin-bottom: 14px; }
        .t-HOME .search input { border-radius: 4px; }
        .t-HOME .brand { font-weight: 500; letter-spacing: .01em; }
        .t-HOME .chip { background: none; border: 1px solid #c8ccbf; border-radius: 4px; }
        .t-HOME .chip.on { background: var(--accent); border-color: var(--accent); }
        .t-HOME .hero.split { display: grid; gap: 0; background: var(--surface); border-radius: 6px; overflow: hidden; }
        .t-HOME .hero.split .banner { background: var(--surface); color: var(--ink); border-radius: 0; padding: 36px 28px; display: flex; flex-direction: column; justify-content: center; }
        .t-HOME .hero.split .banner-photo { border-radius: 0; max-height: none; height: 100%; min-height: 240px; }
        @media (min-width: 860px) { .t-HOME .hero.split { grid-template-columns: 1fr 1.2fr; } .t-HOME .hero.split .banner { padding: 56px 48px; } }
        .t-HOME .banner { background: var(--surface); color: var(--ink); }
        .t-HOME .card { gap: 10px; }
        .t-HOME .card-text .name { font-family: var(--heading); font-size: 17px; }
        .t-HOME .dots { display: flex; gap: 5px; margin: 4px 0 2px; }
        .t-HOME .grid { gap: 28px 18px; }
        .t-HOME .button { border-radius: 4px; }
        .badge { display: inline-block; border: 1px solid rgba(255, 255, 255, .45); border-radius: 18px; padding: 7px 14px; font-size: 13px; }
    </style>
</head>
<body class="t-{{ $theme['id'] }}">
    @if ($isPreview)
        <div class="notice">Preview. Only people with this link can see the store until you publish it.</div>
    @elseif ($site->announcement)
        <div class="notice">{{ $site->announcement }}</div>
    @endif

    <div class="top">
    <header class="wrap">
        <a class="brand" href="{{ route('store.home', ['store' => $site->slug] + $keep) }}">
            @if ($site->logo_path)
                <img src="{{ \App\Support\Photos::url($site->logo_path) }}" alt="">
            @else
                <span class="mark" aria-hidden="true">{{ mb_strtoupper(mb_substr(trim($site->name), 0, 1)) }}</span>
            @endif
            <span class="brand-text">{{ $site->name }}@if ($site->hours)<small class="tagline">{{ $site->hours }}</small>@endif</span>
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
    </div>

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
                <div><span class="badge">Store made with Thousnd Business</span></div>
            @endif
        </div>
    </footer>
</body>
</html>
