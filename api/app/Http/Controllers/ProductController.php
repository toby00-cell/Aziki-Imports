<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Support\CurrentBusiness;
use App\Support\Monitor;
use App\Support\Plans;
use App\Support\Stock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function canSeeCost(): bool
    {
        return $this->current->role() !== 'STAFF';
    }

    /** Validates the request and returns database columns. Fields left out keep their value. */
    private function input(Request $request, ?Product $product = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'category' => ['required', 'string', 'max:100'],
            'price' => ['required', 'integer:strict', 'min:0', 'max:100000000000'],
            'costPrice' => ['sometimes', 'nullable', 'integer:strict', 'min:0', 'max:100000000000'],
            'wholesalePrice' => ['sometimes', 'nullable', 'integer:strict', 'min:0', 'max:100000000000'],
            'sku' => ['sometimes', 'nullable', 'string', 'max:100',
                Rule::unique('products', 'sku')->where('business_id', $this->current->id())->ignore($product?->id)],
            'unit' => ['sometimes', 'nullable', 'string', 'max:30'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'image' => ['sometimes', 'nullable', 'string', 'max:3000000'],
            'lowStockThreshold' => ['sometimes', 'integer:strict', 'min:0', 'max:'.Stock::MAX_QUANTITY],
            'published' => ['sometimes', 'boolean'],
        ]);

        $columns = ['name' => 'name', 'category' => 'category', 'price' => 'price', 'costPrice' => 'cost_price', 'wholesalePrice' => 'wholesale_price', 'sku' => 'sku',
            'unit' => 'unit', 'description' => 'description', 'image' => 'image',
            'lowStockThreshold' => 'low_stock_threshold', 'published' => 'published'];
        $out = [];
        foreach ($columns as $field => $column) {
            if (array_key_exists($field, $data)) {
                $out[$column] = $data[$field];
            }
        }
        if (array_key_exists('unit', $out) && ! $out['unit']) {
            unset($out['unit']);
        }

        return $out;
    }

    public function index(): JsonResponse
    {
        return response()->json(Product::whereNull('archived_at')->orderBy('name')->get()
            ->map(fn (Product $p) => $p->present($this->canSeeCost())));
    }

    public function store(Request $request): JsonResponse
    {
        $input = $this->input($request);
        $product = Plans::adding($this->current->id(), 'products',
            fn () => Product::create($input + ['unit' => 'pc', 'low_stock_threshold' => 100, 'published' => true]));

        return response()->json($product->present(true), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $oldPrice = (int) $product->price;
        $product->update($this->input($request, $product));
        if ((int) $product->price !== $oldPrice) {
            Monitor::repriced($product->name, $oldPrice, (int) $product->price, $request->user(), $product->id);
        }

        return response()->json($product->present(true));
    }

    /** Only products with no history can be deleted, so the audit trail stays whole. */
    public function destroy(string $id): JsonResponse
    {
        DB::transaction(function () use ($id) {
            $product = Stock::lockProduct($id);
            $history = 0;
            foreach (['stock_transactions', 'order_items', 'allocations', 'reconciliations', 'withdrawal_requests', 'invoice_items'] as $table) {
                $history += DB::table($table)->where('business_id', $this->current->id())->where('product_id', $id)->count();
            }
            abort_if($history > 0, 409, "Can't delete \"{$product->name}\": it has {$history} recorded entries. Edit it instead.");

            DB::table('alerts')->where('business_id', $this->current->id())->where('product_id', $id)->delete();
            $product->delete(); // empty inventory rows cascade
        }, 3);

        return response()->json(['ok' => true]);
    }
}
