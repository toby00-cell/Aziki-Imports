<?php

/**
 * Starting points for different kinds of business. They only suggest: units and categories fill the
 * product form's suggestion lists, and `expiry` turns on expiry dates. Nothing here limits what a business can do.
 */
return [
    'types' => [
        'PROVISIONS' => [
            'label' => 'Provisions and supermarket', 'expiry' => true,
            'units' => ['pc', 'pack', 'carton', 'bag', 'tin', 'bottle', 'sachet', 'kg'],
            'categories' => ['Beverages', 'Tinned food', 'Grains and rice', 'Noodles and pasta', 'Cooking oil', 'Toiletries', 'Snacks', 'Dairy'],
        ],
        'PHARMACY' => [
            'label' => 'Pharmacy and chemist', 'expiry' => true,
            'units' => ['pack', 'strip', 'bottle', 'tube', 'sachet', 'vial', 'pc', 'box'],
            'categories' => ['Pain relief', 'Antibiotics', 'Antimalarials', 'Vitamins', 'First aid', 'Skin care', 'Baby care', 'Devices'],
        ],
        'FASHION' => [
            'label' => 'Fashion and clothing', 'expiry' => false,
            'units' => ['pc', 'pair', 'set', 'yard', 'bundle'],
            'categories' => ['Men', 'Women', 'Children', 'Shoes', 'Bags', 'Fabrics', 'Accessories'],
        ],
        'BUILDING' => [
            'label' => 'Building materials', 'expiry' => false,
            'units' => ['bag', 'piece', 'length', 'roll', 'bundle', 'tonne', 'bucket', 'carton'],
            'categories' => ['Cement', 'Iron rods', 'Roofing', 'Tiles', 'Paint', 'Plumbing', 'Electrical', 'Tools'],
        ],
        'ELECTRONICS' => [
            'label' => 'Electronics and phones', 'expiry' => false,
            'units' => ['pc', 'set', 'box', 'pack'],
            'categories' => ['Phones', 'Accessories', 'Laptops', 'TVs and audio', 'Power and solar', 'Cables', 'Appliances'],
        ],
        'WHOLESALE' => [
            'label' => 'Wholesaler or warehouse', 'expiry' => true,
            'units' => ['carton', 'bag', 'pack', 'pc', 'pallet', 'dozen', 'kg'],
            'categories' => [],
        ],
        'OTHER' => [
            'label' => 'Something else', 'expiry' => false,
            'units' => ['pc', 'pack', 'box', 'kg', 'set'],
            'categories' => [],
        ],
    ],
];
