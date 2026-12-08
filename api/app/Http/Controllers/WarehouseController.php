<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Warehouse;
use App\Support\CurrentBusiness;
use App\Support\Plans;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WarehouseController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function visible(Request $request)
    {
        return Warehouse::query()->visibleTo($request->user(), $this->current->role());
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->visible($request)->orderBy('name')->get()->map->present());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120'], 'location' => ['required', 'string', 'max:200']]);

        $warehouse = Plans::adding($this->current->id(), 'warehouses', fn () => Warehouse::create($data));

        return response()->json($warehouse->present(), 201);
    }

    public function inventory(Request $request, string $id): JsonResponse
    {
        // Another business's warehouse, or an unassigned one, simply isn't found.
        $warehouse = $this->visible($request)->findOrFail($id);
        $quantities = DB::table('inventory')->where('business_id', $this->current->id())
            ->where('warehouse_id', $warehouse->id)->where('quantity', '>', 0)->pluck('quantity', 'product_id');
        $products = Product::whereIn('id', $quantities->keys())->orderBy('name')->get();

        return response()->json($products->map(fn ($p) => ['product' => $p->present(), 'quantity' => (int) $quantities[$p->id]]));
    }

    public function summary(Request $request): JsonResponse
    {
        $totals = DB::table('inventory')->where('business_id', $this->current->id())->where('quantity', '>', 0)
            ->groupBy('warehouse_id')->selectRaw('warehouse_id, COUNT(*) AS products, SUM(quantity) AS units')->get()->keyBy('warehouse_id');

        return response()->json($this->visible($request)->orderBy('name')->get()->map(fn ($w) => [
            'warehouse' => $w->present(),
            'productCount' => (int) ($totals[$w->id]->products ?? 0),
            'totalUnits' => (int) ($totals[$w->id]->units ?? 0),
        ]));
    }
}
