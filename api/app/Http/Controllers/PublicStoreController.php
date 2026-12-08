<?php

namespace App\Http\Controllers;

use App\Models\Business;
use App\Support\Cart;
use App\Support\Photos;
use App\Support\Plans;
use App\Support\PreviewLink;
use App\Support\Storefront;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Shared by every public store page. No sign-in, no sessions, no scripts. */
abstract class PublicStoreController extends Controller
{
    private const NOTICES = [
        'added' => 'Added to your bag.',
        'soldout' => "That's sold out, so it wasn't added.",
        'limit' => "That's all we have, or your bag is full.",
        'payment' => "We couldn't start the payment. Try again, or message the shop.",
    ];

    /** Messages are picked from this list, never taken from the address bar. */
    protected function notice(Request $request): ?string
    {
        $key = $request->query('notice');

        return is_string($key) ? (self::NOTICES[$key] ?? null) : null;
    }

    /** Refuses forms posted from another website. */
    protected function sameOrigin(Request $request): void
    {
        $origin = $request->headers->get('Origin');
        if ($origin === null) {
            return;
        }
        $parts = parse_url($origin);
        $host = ($parts['host'] ?? '').(isset($parts['port']) ? ':'.$parts['port'] : '');
        abort_unless(strcasecmp($host, $request->getHttpHost()) === 0, 403);
    }

    /** @return array{0: Storefront, 1: array} the store and the values every page needs */
    protected function open(Request $request, string $slug): array
    {
        $site = Storefront::find($slug);
        abort_unless($site, 404);
        $token = $request->query('preview');
        $preview = PreviewLink::valid($site, $token);
        abort_unless($site->published_at || $preview, 404);

        $theme = $site->theme();
        $shop = new Storefront($site);

        return [$shop, [
            'site' => $site, 'theme' => $theme, 'accent' => $site->accent ?: $theme['accent'],
            'currency' => Business::findOrFail($site->business_id)->currency,
            'isPreview' => $preview && ! $site->published_at,
            'keep' => $preview ? ['preview' => $token] : [], // carried on every link
            'categories' => $shop->categories(),
            'canOrder' => $site->published_at !== null, // a draft can be looked at, not bought from
            'bag' => array_sum(Cart::read($request, $site)),
        ]];
    }

    protected function page(string $view, array $data, int $status = 200): Response
    {
        $data['badge'] = Plans::showsBadge($data['site']->business_id); // only the Free plan carries "made with StockWise"
        $images = "'self' data:";
        $sample = parse_url((string) Photos::url('x'));
        if (isset($sample['scheme'], $sample['host'])) {
            $images .= " {$sample['scheme']}://{$sample['host']}".(isset($sample['port']) ? ":{$sample['port']}" : '');
        }

        return response()->view($view, $data, $status)->withHeaders([
            'Content-Security-Policy' => "default-src 'none'; img-src {$images}; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; form-action 'self' https://checkout.paystack.com; base-uri 'none'; frame-ancestors 'none'",
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Cache-Control' => 'private, no-store', // pages show the shopper's own bag
        ]);
    }
}
