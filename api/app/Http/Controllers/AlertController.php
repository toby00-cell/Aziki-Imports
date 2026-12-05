<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use App\Support\Access;
use App\Support\CurrentBusiness;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    /** Staff see alerts for their warehouses, plus product-wide ones. */
    public function index(Request $request, CurrentBusiness $current): JsonResponse
    {
        $query = Alert::with(['warehouse', 'product']);
        if ($current->role() === 'STAFF') {
            $ids = Access::warehouseIds($request->user());
            $query->where(fn ($q) => $q->whereIn('warehouse_id', $ids)->orWhereNull('warehouse_id'));
        }

        return response()->json($query->orderByDesc('created_at')->orderByDesc('id')->get()->map->present());
    }

    public function review(string $id): JsonResponse
    {
        Alert::findOrFail($id)->update(['reviewed' => true]);

        return response()->json(['ok' => true]);
    }
}
