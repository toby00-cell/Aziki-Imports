<?php

namespace App\Http\Controllers;

use App\Models\Business;
use App\Models\StoreSite;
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
        $keep = $preview ? ['preview' => $token] : [];
        if ($preview) {
            // The owner can try changes before saving them. Only on a valid preview link, never stored.
            $site = clone $site;
            [$theme, $tried] = $this->tryOut($request, $site, $theme);
            $keep += $tried;
        }
        $shop = new Storefront($site);

        return [$shop, [
            'site' => $site, 'theme' => $theme, 'accent' => $site->accent ?: $theme['accent'],
            'currency' => Business::findOrFail($site->business_id)->currency,
            'isPreview' => $preview && ! $site->published_at,
            'keep' => $keep, // carried on every link
            'embed' => $preview, // the owner's own site may show a preview in a frame
            'categories' => $shop->categories(),
            'canOrder' => $site->published_at !== null, // a draft can be looked at, not bought from
            'bag' => array_sum(Cart::read($request, $site)),
        ]];
    }

    /** @return array{0: array, 1: array} the theme and the tried values, both safe to put in a link */
    private function tryOut(Request $request, StoreSite $site, array $theme): array
    {
        $tried = [];
        $text = function (string $key, int $max) use ($request): ?string {
            $value = $request->query($key);

            return is_string($value) && trim($value) !== '' ? mb_substr(trim($value), 0, $max) : null;
        };
        $template = $request->query('t');
        if (is_string($template) && array_key_exists($template, config('store_themes'))) {
            $theme = config('store_themes.'.$template); // a template the plan locks can still be looked at
            $site->template = $template;
            $tried['t'] = $template;
        }
        $accent = $request->query('a');
        if (is_string($accent) && preg_match('/^#[0-9a-fA-F]{6}$/D', $accent)) {
            $site->accent = $accent;
            $tried['a'] = $accent;
        }
        foreach (['n' => ['name', 120], 'm' => ['announcement', 160], 'bt' => ['banner_title', 120], 'bx' => ['banner_text', 300]] as $key => [$field, $max]) {
            if (($value = $text($key, $max)) !== null) {
                $site->{$field} = $value;
                $tried[$key] = $value;
            }
        }

        return [$theme, $tried];
    }

    protected function page(string $view, array $data, int $status = 200): Response
    {
        $data['badge'] = Plans::showsBadge($data['site']->business_id); // only the Free plan carries "made with Thousnd Business"
        $images = "'self' data:";
        $sample = parse_url((string) Photos::url('x'));
        if (isset($sample['scheme'], $sample['host'])) {
            $images .= " {$sample['scheme']}://{$sample['host']}".(isset($sample['port']) ? ":{$sample['port']}" : '');
        }

        $frame = "'none'";
        if (! empty($data['embed'])) {
            $app = parse_url((string) config('stockwise.frontend_url'));
            if (isset($app['scheme'], $app['host'])) {
                $frame = "{$app['scheme']}://{$app['host']}".(isset($app['port']) ? ":{$app['port']}" : '');
            }
        }

        return response()->view($view, $data, $status)->withHeaders([
            'Content-Security-Policy' => "default-src 'none'; img-src {$images}; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; form-action 'self' https://checkout.paystack.com; base-uri 'none'; frame-ancestors {$frame}",
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Cache-Control' => 'private, no-store', // pages show the shopper's own bag
        ]);
    }
}
