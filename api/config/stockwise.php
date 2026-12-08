<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // Where store photos are kept: "public" on this server now, "s3" (Cloudflare R2) later.
    'photos_disk' => env('PHOTOS_DISK', 'public'),

    // Test keys start with sk_test_. Keep the real value in .env only.
    'paystack_secret' => env('PAYSTACK_SECRET_KEY'),
];
