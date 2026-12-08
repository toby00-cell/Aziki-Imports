<?php

namespace App\Support;

use App\Models\Alert;
use App\Models\Product;
use App\Models\StockTransaction;
use Illuminate\Support\Facades\DB;

/**
 * Every change to stock goes through here, inside a transaction. The order is
 * always: lock the product, then change its inventory. Changes to one product
 * therefore happen one at a time, and stock can't be taken twice.
 */
class Stock
{
    public const MAX_QUANTITY = 1_000_000;

    // A withdrawal this many times the recent average is flagged, once there
    // are at least MIN_SAMPLE earlier withdrawals to compare with.
    private const UNUSUAL_MULTIPLIER = 3;

    private const MIN_SAMPLE = 3;

    public static function quantityRules(int $min = 1): array
    {
        return ['required', 'integer:strict', 'min:'.$min, 'max:'.self::MAX_QUANTITY];
    }

    public static function lockProduct(string $productId): Product
    {
        return Product::whereKey($productId)->lockForUpdate()->firstOrFail();
    }

    public static function level(string $warehouseId, string $productId): int
    {
        return (int) self::row($warehouseId, $productId)->value('quantity');
    }

    /** Adds units, creating the inventory row if needed. Adding 0 just locks it. */
    public static function add(string $warehouseId, string $productId, int $quantity): void
    {
        DB::statement(
            'INSERT INTO inventory (business_id, warehouse_id, product_id, quantity) VALUES (?, ?, ?, ?) AS incoming
             ON DUPLICATE KEY UPDATE quantity = inventory.quantity + incoming.quantity',
            [app(CurrentBusiness::class)->id(), $warehouseId, $productId, $quantity],
        );
    }

    public static function set(string $warehouseId, string $productId, int $quantity): void
    {
        self::row($warehouseId, $productId)->update(['quantity' => $quantity]);
    }

    /** One conditional UPDATE: succeeds only if the units are really there. Returns the new level. */
    public static function take(string $warehouseId, string $productId, int $quantity): int
    {
        $taken = self::row($warehouseId, $productId)->where('quantity', '>=', $quantity)->decrement('quantity', $quantity);
        abort_if($taken === 0, 409, 'Not enough stock available');

        return self::level($warehouseId, $productId);
    }

    /**
     * A direct withdrawal. A repeated clientRef (an offline entry sent twice)
     * returns the first result instead of taking stock again.
     *
     * @return array{transaction: StockTransaction, newLevel: int, repeated: bool}
     */
    public static function withdraw(string $warehouseId, string $productId, int $quantity, string $reason, string $userId, ?string $clientRef = null): array
    {
        return DB::transaction(function () use ($warehouseId, $productId, $quantity, $reason, $userId, $clientRef) {
            $product = self::lockProduct($productId);

            if ($clientRef && $existing = StockTransaction::where('client_ref', $clientRef)->first()) {
                $same = $existing->warehouse_id === $warehouseId && $existing->product_id === $productId
                    && (int) $existing->quantity === $quantity;
                abort_unless($same, 409, 'That entry reference was already used for a different withdrawal');

                return ['transaction' => $existing, 'newLevel' => self::level($warehouseId, $productId), 'repeated' => true];
            }

            $newLevel = self::take($warehouseId, $productId, $quantity);
            $transaction = StockTransaction::create([
                'warehouse_id' => $warehouseId, 'product_id' => $productId, 'direction' => 'OUT', 'quantity' => $quantity,
                'reason' => $reason, 'source' => 'MANUAL', 'recorded_by_id' => $userId, 'client_ref' => $clientRef,
            ]);
            self::checkAlerts($product, $warehouseId, $transaction);

            return ['transaction' => $transaction, 'newLevel' => $newLevel, 'repeated' => false];
        }, 3);
    }

    /** Call after logging a withdrawal, in the same transaction. */
    public static function checkAlerts(Product $product, string $warehouseId, StockTransaction $withdrawal): void
    {
        $combined = (int) DB::table('inventory')->where('business_id', $product->business_id)
            ->where('product_id', $product->id)->sum('quantity');

        if ($combined < $product->low_stock_threshold
            && ! Alert::where('type', 'LOW_STOCK')->where('product_id', $product->id)->where('reviewed', false)->exists()) {
            Alert::create([
                'type' => 'LOW_STOCK', 'product_id' => $product->id,
                'message' => "{$product->name} is low on stock ({$combined} {$product->unit} left, threshold {$product->low_stock_threshold})",
            ]);
        }

        // Compare with earlier withdrawals only, not the one just recorded.
        $earlier = StockTransaction::where('warehouse_id', $warehouseId)->where('product_id', $product->id)
            ->where('direction', 'OUT')->whereKeyNot($withdrawal->id)
            ->orderByDesc('created_at')->orderByDesc('id')->limit(50)->pluck('quantity');

        // Unusual-withdrawal alerts are part of the Business plan. Low-stock alerts are for everyone.
        if (Plans::allows($product->business_id, 'advanced') && $earlier->count() >= self::MIN_SAMPLE
            && $withdrawal->quantity > $earlier->avg() * self::UNUSUAL_MULTIPLIER
            && ! Alert::where('type', 'UNUSUAL_WITHDRAWAL')->where('product_id', $product->id)
                ->where('warehouse_id', $warehouseId)->where('reviewed', false)->exists()) {
            Alert::create([
                'type' => 'UNUSUAL_WITHDRAWAL', 'warehouse_id' => $warehouseId, 'product_id' => $product->id,
                'message' => "Unusual withdrawal: {$withdrawal->quantity} {$product->name} (recent average ".round($earlier->avg()).')',
            ]);
        }
    }

    private static function row(string $warehouseId, string $productId)
    {
        return DB::table('inventory')->where('business_id', app(CurrentBusiness::class)->id())
            ->where('warehouse_id', $warehouseId)->where('product_id', $productId);
    }
}
