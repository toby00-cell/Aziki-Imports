<?php

namespace App\Http\Controllers;

use App\Models\Reconciliation;
use App\Models\StockTransaction;
use App\Support\Access;
use App\Support\Stock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReconciliationController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Reconciliation::with(['warehouse', 'product'])
            ->orderByDesc('created_at')->orderByDesc('id')->get()->map->present());
    }

    /** Corrects stock to a physical count, and logs the difference rather than silently overwriting it. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouseId' => ['required', 'string', Access::owned('warehouses')],
            'productId' => ['required', 'string', Access::owned('products')],
            'countedQty' => Stock::quantityRules(0),
            'note' => ['nullable', 'string', 'max:400'],
        ]);
        $note = $data['note'] ?? '';

        $record = DB::transaction(function () use ($request, $data, $note) {
            ['warehouseId' => $warehouse, 'productId' => $product, 'countedQty' => $counted] = $data;
            Stock::lockProduct($product);
            Stock::add($warehouse, $product, 0);
            $system = Stock::level($warehouse, $product);
            $variance = $counted - $system;
            Stock::set($warehouse, $product, $counted);

            $record = Reconciliation::create([
                'warehouse_id' => $warehouse, 'product_id' => $product, 'system_qty' => $system,
                'counted_qty' => $counted, 'variance' => $variance, 'note' => $note, 'recorded_by_id' => $request->user()->id,
            ]);
            if ($variance !== 0) {
                StockTransaction::create([
                    'warehouse_id' => $warehouse, 'product_id' => $product, 'direction' => $variance > 0 ? 'IN' : 'OUT',
                    'quantity' => abs($variance), 'reason' => 'Reconciliation adjustment'.($note !== '' ? ": {$note}" : ''),
                    'source' => 'MANUAL', 'recorded_by_id' => $request->user()->id,
                ]);
            }

            return $record;
        }, 3);

        return response()->json($record->present(), 201);
    }
}
