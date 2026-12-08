<?php

namespace App\Support;

use App\Models\StoreSite;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;

/**
 * The shopping bag lives in one cookie per store. Its contents are only ever
 * treated as a wish list: names, prices and stock always come from the database.
 */
class Cart
{
    public const MAX_LINES = 20;

    public const MAX_QUANTITY = 50;

    public static function name(StoreSite $site): string
    {
        return 'bag_'.strtolower($site->id);
    }

    /** @return array<string, int> product ID to quantity */
    public static function read(Request $request, StoreSite $site): array
    {
        $raw = $request->cookie(self::name($site));
        $items = [];
        foreach (is_string($raw) ? explode('.', substr($raw, 0, 1500)) : [] as $pair) {
            if (preg_match('/^([A-Za-z0-9_-]{1,32}):(\d{1,3})$/D', $pair, $m) && (int) $m[2] > 0 && count($items) < self::MAX_LINES) {
                $items[$m[1]] = min((int) $m[2], self::MAX_QUANTITY);
            }
        }

        return $items;
    }

    public static function cookie(Request $request, StoreSite $site, array $items): Cookie
    {
        $value = collect($items)->map(fn ($quantity, $id) => "{$id}:{$quantity}")->implode('.');

        // SameSite=Lax: other websites cannot make a shopper's browser send this with their forms.
        return new Cookie(self::name($site), $value, $value === '' ? 1 : now()->addDays(14), '/s/'.$site->slug,
            null, $request->isSecure(), true, false, 'lax');
    }

    /**
     * The bag as it stands against today's catalogue. Lines for things no longer
     * on sale are left out.
     */
    public static function lines(Storefront $shop, array $items): array
    {
        if ($items === []) {
            return [];
        }
        $listingIds = $shop->listingIdsFor(array_keys($items));
        $listings = $shop->listings()->whereIn('listings.id', $listingIds)->get()->keyBy('id');
        $variants = $shop->variants($listings->keys()->all())->flatten(1)->keyBy('id');
        $photos = $shop->photos($listings->keys()->all());
        $lines = [];
        foreach ($items as $productId => $quantity) {
            $variant = $variants->get($productId);
            if (! $variant) {
                continue;
            }
            $listing = $listings[$variant->listing_id];
            $madeToOrder = $listing->fulfilment === 'MADE_TO_ORDER';
            $lines[] = (object) [
                'id' => (string) $productId, 'listing' => $listing, 'variant' => $variant, 'quantity' => $quantity,
                'options' => collect([$variant->colour, $variant->size])->filter()->implode(', '),
                'total' => (int) $variant->price * $quantity,
                'enough' => $madeToOrder || $variant->units >= $quantity,
                'units' => $madeToOrder ? self::MAX_QUANTITY : (int) $variant->units,
                'photo' => ($photos->get($listing->id) ?? collect())->first(),
            ];
        }

        return $lines;
    }
}
