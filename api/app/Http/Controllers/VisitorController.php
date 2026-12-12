<?php

namespace App\Http\Controllers;

use App\Support\CurrentBusiness;
use App\Support\Visits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VisitorController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $days = (int) ($request->validate(['days' => ['sometimes', 'in:7,30,90']])['days'] ?? 7);

        return response()->json(Visits::report(app(CurrentBusiness::class)->id(), $days));
    }
}
