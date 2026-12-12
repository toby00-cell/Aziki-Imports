<?php

namespace App\Http\Controllers;

use App\Support\CurrentBusiness;
use App\Support\Referrals;
use Illuminate\Http\JsonResponse;

class ReferralController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    public function show(): JsonResponse
    {
        return response()->json(Referrals::summary($this->current->id()));
    }
}
