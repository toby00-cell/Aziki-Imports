<?php

return [
    // Set VISITS_BEHIND_CLOUDFLARE=true only when every request reaches the server through Cloudflare
    // (and the server refuses direct traffic). Only then are its location and IP headers believed.
    'behind_cloudflare' => (bool) env('VISITS_BEHIND_CLOUDFLARE', false),
];
