<?php

namespace App\Http\Middleware;

use App\Support\CurrentBusiness;
use App\Support\Plans;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** plan:requests or plan:advanced. Answers 402 when the business's plan doesn't include it. */
class RequirePlan
{
    public function handle(Request $request, Closure $next, string $feature): Response
    {
        $businessId = app(CurrentBusiness::class)->id();
        abort_unless(Plans::allows($businessId, $feature), 402, Plans::lockedMessage($feature));

        return $next($request);
    }
}
