<?php

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    // Only the web app may call the API from a browser.
    'allowed_origins' => [rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/')],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
