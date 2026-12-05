<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reconciliation extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['warehouse_id', 'product_id', 'system_qty', 'counted_qty', 'variance', 'note', 'recorded_by_id'];

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function present(): array
    {
        $data = [
            'id' => $this->id, 'date' => $this->created_at->toIso8601String(),
            'warehouseId' => $this->warehouse_id, 'productId' => $this->product_id,
            'systemQty' => (int) $this->system_qty, 'countedQty' => (int) $this->counted_qty,
            'variance' => (int) $this->variance, 'note' => $this->note,
            'recordedBy' => $this->recorded_by_id, 'recordedById' => $this->recorded_by_id,
        ];
        if ($this->relationLoaded('warehouse')) {
            $data['warehouse'] = $this->warehouse->present();
        }
        if ($this->relationLoaded('product')) {
            $data['product'] = $this->product->present();
        }

        return $data;
    }
}
