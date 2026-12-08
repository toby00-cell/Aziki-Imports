<?php

namespace App\Support;

use App\Models\StoreSite;

/** Lets the owner look at a draft store. The link stops working after two hours. */
class PreviewLink
{
    public static function url(StoreSite $site): string
    {
        $expires = now()->addHours(2)->getTimestamp();

        return route('store.home', ['store' => $site->slug, 'preview' => $expires.'.'.self::sign($site, $expires)]);
    }

    public static function valid(StoreSite $site, mixed $token): bool
    {
        if (! is_string($token) || ! preg_match('/^(\d{1,12})\.([a-f0-9]{64})$/D', $token, $m)) {
            return false;
        }

        return (int) $m[1] > now()->getTimestamp() && hash_equals(self::sign($site, (int) $m[1]), $m[2]);
    }

    private static function sign(StoreSite $site, int $expires): string
    {
        return hash_hmac('sha256', "store-preview|{$site->id}|{$expires}", config('app.key'));
    }
}
