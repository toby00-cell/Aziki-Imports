<?php

namespace App\Http\Controllers;

use App\Models\Business;
use App\Support\CurrentBusiness;
use App\Support\Presets;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BusinessTypeController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function body(): array
    {
        $type = Business::whereKey($this->current->id())->value('business_type');

        return ['type' => $type, 'preset' => Presets::for($type), 'options' => Presets::all()];
    }

    public function show(): JsonResponse
    {
        return response()->json($this->body());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate(['type' => ['required', Rule::in(Presets::keys())]]);
        Business::whereKey($this->current->id())->update(['business_type' => $data['type']]);

        return response()->json($this->body());
    }
}
