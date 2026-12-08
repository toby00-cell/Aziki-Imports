<?php

namespace App\Http\Controllers;

use App\Models\Allocation;
use App\Models\ImportShipment;
use App\Models\StockTransaction;
use App\Support\Access;
use App\Support\Monitor;
use App\Support\Stock;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TransactionController extends Controller
{
    /** The stock log. Staff only see their assigned warehouses. */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'warehouseId' => ['nullable', 'string', 'max:32'],
            'productId' => ['nullable', 'string', 'max:32'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'q' => ['nullable', 'string', 'max:100'],
        ]);
        $allowed = Access::warehouseIds($request->user());
        $warehouse = $filters['warehouseId'] ?? null;
        $product = $filters['productId'] ?? null;

        $query = StockTransaction::with(['warehouse', 'product', 'recordedBy', 'requestedBy', 'approvedBy'])
            ->whereIn('warehouse_id', $allowed);
        if ($warehouse && $warehouse !== 'ALL') {
            Access::requireWarehouse($request->user(), $warehouse);
            $query->where('warehouse_id', $warehouse);
        }
        if ($product && $product !== 'ALL') {
            $query->where('product_id', $product);
        }
        if ($from = $filters['from'] ?? null) {
            $query->where('created_at', '>=', $from.' 00:00:00');
        }
        if ($to = $filters['to'] ?? null) {
            $query->where('created_at', '<=', $to.' 23:59:59');
        }
        if ($q = $filters['q'] ?? null) {
            $like = '%'.addcslashes($q, '%_\\').'%';
            $query->where(fn (Builder $w) => $w->where('reason', 'like', $like)
                ->orWhereHas('product', fn (Builder $p) => $p->where('name', 'like', $like)));
        }

        return response()->json($query->orderByDesc('created_at')->orderByDesc('id')->get()->map->present());
    }

    public function currentStock(Request $request): JsonResponse
    {
        $data = $request->validate(['warehouseId' => ['required', 'string'], 'productId' => ['required', 'string']]);
        Access::requireWarehouse($request->user(), $data['warehouseId']);

        return response()->json(['quantity' => Stock::level($data['warehouseId'], $data['productId'])]);
    }

    public function withdraw(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouseId' => ['required', 'string', Access::owned('warehouses')],
            'productId' => ['required', 'string', Access::owned('products')],
            'quantity' => Stock::quantityRules(),
            'reason' => ['required', 'string', 'max:500'],
            'clientRef' => ['nullable', 'string', 'max:64'],
        ]);
        $result = Stock::withdraw($data['warehouseId'], $data['productId'], $data['quantity'], $data['reason'],
            $request->user()->id, $data['clientRef'] ?? null);
        if (! $result['repeated']) {
            Monitor::withdrew($data['productId'], $data['quantity'], $data['reason'], $request->user(), $data['productId']);
        }

        return response()->json(
            ['transaction' => $result['transaction']->present(), 'newLevel' => $result['newLevel']],
            $result['repeated'] ? 200 : 201,
        );
    }

    /** A shipment split across warehouses. Each allocation gets its own log entry. */
    public function import(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplierRef' => ['required', 'string', 'max:200'],
            'allocations' => ['required', 'array', 'min:1', 'max:200'],
            'allocations.*.warehouseId' => ['required', 'string', Access::owned('warehouses')],
            'allocations.*.productId' => ['required', 'string', Access::owned('products')],
            'allocations.*.quantity' => Stock::quantityRules(),
        ]);

        $shipment = DB::transaction(function () use ($data, $request) {
            // Lock products in a fixed order so two imports can't deadlock.
            $ordered = collect($data['allocations'])->sortBy([['productId', 'asc'], ['warehouseId', 'asc']])->values();
            $ordered->pluck('productId')->unique()->each(fn ($id) => Stock::lockProduct($id));

            $shipment = ImportShipment::create(['supplier_ref' => $data['supplierRef'], 'recorded_by_id' => $request->user()->id]);
            foreach ($ordered as $a) {
                Allocation::create(['shipment_id' => $shipment->id, 'warehouse_id' => $a['warehouseId'],
                    'product_id' => $a['productId'], 'quantity' => $a['quantity']]);
                Stock::add($a['warehouseId'], $a['productId'], $a['quantity']);
                StockTransaction::create([
                    'warehouse_id' => $a['warehouseId'], 'product_id' => $a['productId'], 'direction' => 'IN',
                    'quantity' => $a['quantity'], 'reason' => "Shipment {$data['supplierRef']}", 'source' => 'IMPORT',
                    'recorded_by_id' => $request->user()->id,
                ]);
            }

            return $shipment;
        }, 3);

        Monitor::received($data['supplierRef'], (int) collect($data['allocations'])->sum('quantity'), $request->user());

        return response()->json($shipment->present(), 201);
    }
}
