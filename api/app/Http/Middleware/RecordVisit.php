<?php

namespace App\Http\Middleware;

use App\Support\Storefront;
use App\Support\Visits;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Counts a visit to a published store page. Runs after the page has been sent, so it never slows a shopper down.
 * Skips bots and link previews, the owner's draft previews, and anything that is not a normal page.
 */
class RecordVisit
{
    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        try {
            if (! $request->isMethod('GET') || $response->getStatusCode() !== 200 || $request->query('preview') !== null
                || Visits::isBot($request->userAgent())) {
                return;
            }
            $site = Storefront::find((string) $request->route('store'));
            if ($site && $site->published_at) {
                Visits::record($site->business_id, $request);
            }
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
