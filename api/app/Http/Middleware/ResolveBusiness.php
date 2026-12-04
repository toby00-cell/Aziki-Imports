<?php

namespace App\Http\Middleware;

use App\Models\Membership;
use App\Support\CurrentBusiness;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Picks the business for this request. The X-Business-Id header is only a
 * choice among the signed-in user's own memberships, never proof of access.
 */
class ResolveBusiness
{
    public function handle(Request $request, Closure $next): Response
    {
        $query = Membership::where('user_id', $request->user()->id);
        if ($wanted = $request->header('X-Business-Id')) {
            $query->where('business_id', $wanted);
        }
        $membership = $query->orderBy('created_at')->orderBy('id')->first();
        abort_unless($membership, 403, 'You do not have access to this business');

        $current = app(CurrentBusiness::class);
        $current->set($membership);

        try {
            return $next($request);
        } finally {
            $current->set(null);
        }
    }
}
