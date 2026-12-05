<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alert extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['type', 'message', 'warehouse_id', 'product_id', 'reviewed'];

    protected function casts(): array
    {
        return ['reviewed' => 'boolean'];
    }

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
        return [
            'id' => $this->id, 'type' => $this->type, 'message' => $this->message,
            'warehouseId' => $this->warehouse_id, 'productId' => $this->product_id,
            'timestamp' => $this->created_at->toIso8601String(), 'reviewed' => (bool) $this->reviewed,
            'warehouse' => $this->warehouse?->present(), 'product' => $this->product?->present(),
        ];
    }
}
