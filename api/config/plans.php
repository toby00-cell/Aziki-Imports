<?php

/**
 * What each plan includes. The one place the limits live: the API reads them
 * from here and nothing else decides what a business may do.
 * Prices are in kobo. A null limit means no limit; null templates means all of them.
 */
return [
    'trial_days' => 14,
    'grace_days' => 7,
    'reminder_days' => 3,

    'plans' => [
        'FREE' => [
            'name' => 'Free',
            'limits' => ['warehouses' => 1, 'users' => 1, 'products' => 30],
            'templates' => ['MARKET'],
            'badge' => true,
            'requests' => false,
            'advanced' => false,
            'invoices' => false,
            'activity' => false,
            'visitors' => false,
            'money' => false,
            'report' => false,
            'tax' => false,
            'forecast' => false,
            'restock' => false,
            'alerts' => false,
            'price' => null,
        ],
        'STARTER' => [
            'name' => 'Starter',
            'limits' => ['warehouses' => 2, 'users' => 3, 'products' => 300],
            'templates' => null,
            'badge' => false,
            'requests' => true,
            'advanced' => false,
            'invoices' => true,
            'activity' => true,
            'visitors' => true,
            'money' => true,
            'report' => true,
            'tax' => true,
            'forecast' => false,
            'restock' => true,
            'alerts' => false,
            'price' => ['MONTHLY' => 450_000, 'YEARLY' => 4_500_000],
        ],
        'BUSINESS' => [
            'name' => 'Business',
            'limits' => ['warehouses' => 5, 'users' => 10, 'products' => null],
            'templates' => null,
            'badge' => false,
            'requests' => true,
            'advanced' => true,
            'invoices' => true,
            'activity' => true,
            'visitors' => true,
            'money' => true,
            'report' => true,
            'tax' => true,
            'forecast' => true,
            'restock' => true,
            'alerts' => true,
            'price' => ['MONTHLY' => 1_200_000, 'YEARLY' => 12_000_000],
        ],
    ],
];
