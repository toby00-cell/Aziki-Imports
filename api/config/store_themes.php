<?php

// The six store designs. The owner picks one and may change the accent colour.
return [
    'MARKET' => [
        'id' => 'MARKET', 'name' => 'Market', 'accent' => '#146c43', 'heading_font' => 'Archivo', 'body_font' => 'Archivo',
        'font_url' => 'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;800&display=swap',
        'background' => '#ffffff', 'ink' => '#14201a', 'surface' => '#f1f4f2', 'muted' => '#4d5b53',
        'radius' => 10, 'layout' => 'grid', 'ratio' => '1 / 1',
        'size_label' => 'Size', 'colour_label' => 'Colour', 'heading' => 'Shop our products',
    ],
    'FASHION' => [
        'id' => 'FASHION', 'name' => 'Fashion', 'accent' => '#3b3556', 'heading_font' => 'Playfair Display', 'body_font' => 'Inter',
        'font_url' => 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600&family=Inter:wght@400;500;600&display=swap',
        'background' => '#ffffff', 'ink' => '#17151a', 'surface' => '#f2f1f3', 'muted' => '#5d5763',
        'radius' => 22, 'layout' => 'grid', 'ratio' => '4 / 5',
        'size_label' => 'Size', 'colour_label' => 'Colour', 'heading' => 'New arrivals',
    ],
    'COUNTER' => [
        'id' => 'COUNTER', 'name' => 'Counter', 'accent' => '#a8380f', 'heading_font' => 'Bricolage Grotesque', 'body_font' => 'Inter',
        'font_url' => 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=Inter:wght@400;500;600&display=swap',
        'background' => '#f5f5f3', 'ink' => '#1a1a18', 'surface' => '#ffffff', 'muted' => '#55524c',
        'radius' => 16, 'layout' => 'list', 'ratio' => '1 / 1',
        'size_label' => 'Portion', 'colour_label' => 'Option', 'heading' => 'Today\'s menu',
    ],
    'GADGETS' => [
        'id' => 'GADGETS', 'name' => 'Phones and gadgets', 'accent' => '#1d4ed8', 'heading_font' => 'Space Grotesk', 'body_font' => 'Inter',
        'font_url' => 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600&display=swap',
        'background' => '#f4f6f8', 'ink' => '#101820', 'surface' => '#ffffff', 'muted' => '#4a5866',
        'radius' => 10, 'layout' => 'grid', 'ratio' => '1 / 1',
        'size_label' => 'Storage or size', 'colour_label' => 'Colour', 'heading' => 'Latest stock',
    ],
    'BEAUTY' => [
        'id' => 'BEAUTY', 'name' => 'Beauty', 'accent' => '#8f2d4e', 'heading_font' => 'DM Serif Display', 'body_font' => 'DM Sans',
        'font_url' => 'https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;700&display=swap',
        'background' => '#ffffff', 'ink' => '#241a1d', 'surface' => '#f5eff0', 'muted' => '#65545a',
        'radius' => 22, 'layout' => 'grid', 'ratio' => '1 / 1',
        'size_label' => 'Size', 'colour_label' => 'Shade', 'heading' => 'Shop the range',
    ],
    'HOME' => [
        'id' => 'HOME', 'name' => 'Home and furniture', 'accent' => '#4a5d3a', 'heading_font' => 'Fraunces', 'body_font' => 'Work Sans',
        'font_url' => 'https://fonts.googleapis.com/css2?family=Fraunces:wght@500&family=Work+Sans:wght@400;500;600&display=swap',
        'background' => '#ffffff', 'ink' => '#1e211c', 'surface' => '#eef0ea', 'muted' => '#52584b',
        'radius' => 6, 'layout' => 'grid', 'ratio' => '4 / 3',
        'size_label' => 'Size', 'colour_label' => 'Finish', 'heading' => 'Our pieces',
    ],
];
