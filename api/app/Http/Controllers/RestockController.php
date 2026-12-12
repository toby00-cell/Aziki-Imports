<?php

namespace App\Http\Controllers;

use App\Support\CurrentBusiness;
use App\Support\Restock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RestockController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    public function show(Request $request): JsonResponse
    {
        $q = $request->validate([
            'lead' => ['sometimes', 'integer', 'min:1', 'max:60'],
            'cover' => ['sometimes', 'integer', 'min:7', 'max:90'],
            'window' => ['sometimes', 'in:30,60,90'],
        ]);

        return response()->json(Restock::advise($this->current->id(), (int) ($q['lead'] ?? 7), (int) ($q['cover'] ?? 30), (int) ($q['window'] ?? 30)));
    }
}
