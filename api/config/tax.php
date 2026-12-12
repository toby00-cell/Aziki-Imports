<?php

// Nigerian tax rules as StockWise understands them. These are guides for a checklist, not tax advice.
// When the rules change, edit this file: nothing else in the app has the figures written into it.
return [
    'checked_on' => '2026-12-10',

    // Amounts in kobo.
    'small_business_turnover' => 100_000_000 * 100,   // turnover of 100 million naira or less (and fixed assets under 250 million)
    'small_business_assets' => 250_000_000 * 100,
    'vat_other_reference' => 50_000_000 * 100,        // some published guides give 50 million as the VAT limit

    'remind_days_before' => 5,
    'remind_days_after' => 7,

    'sources' => [
        ['title' => 'PwC Nigeria: tax reform acts, top 20 changes', 'url' => 'https://www.pwc.com/ng/en/assets/pdf/the-nigeria-tax-reform-acts-top-20-changes-to-know-and-top-6-things-to-do-pwc.pdf'],
        ['title' => 'Forvis Mazars: VAT changes under the 2025 Tax Act', 'url' => 'https://www.forvismazars.com/ng/en/services/tax/nigeria-s-tax-reform-in-focus/2025-nta-vat-key-business-changes'],
        ['title' => 'Techpoint Africa: tax reform acts for small businesses', 'url' => 'https://techpoint.africa/guide/nigerian-tax-reform-acts/'],
        ['title' => 'Tax filing deadlines in Nigeria (TaxAgent.ng)', 'url' => 'https://taxagent.ng/tax-filing-deadlines-in-nigeria/'],
        ['title' => 'Nigeria Revenue Service', 'url' => 'https://www.nrs.gov.ng'],
    ],
];
