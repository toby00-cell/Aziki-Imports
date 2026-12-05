<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use App\Models\Concerns\PresentsPeople;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WithdrawalRequest extends Model
{
    use BelongsToBusiness, HasUlids, PresentsPeople;

    protected $fillable = ['warehouse_id', 'product_id', 'quantity', 'reason', 'receipt_image', 'requested_by_id',
        'status', 'decided_by_id', 'decided_at', 'decision_note'];

    protected function casts(): array
    {
        return ['decided_at' => 'datetime'];
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by_id');
    }

    public function decidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by_id');
    }

    public function present(): array
    {
        $data = [
            'id' => $this->id, 'date' => $this->created_at->toIso8601String(),
            'warehouseId' => $this->warehouse_id, 'productId' => $this->product_id,
            'quantity' => (int) $this->quantity, 'reason' => $this->reason, 'receiptImage' => $this->receipt_image,
            'requestedById' => $this->requested_by_id, 'status' => $this->status ?? 'PENDING',
            'decidedById' => $this->decided_by_id, 'decidedAt' => $this->decided_at?->toIso8601String(),
            'decisionNote' => $this->decision_note,
        ];
        foreach (['requestedBy', 'decidedBy'] as $relation) {
            if ($this->relationLoaded($relation)) {
                $data[$relation] = $this->person($this->getRelation($relation));
            }
        }
        if ($this->relationLoaded('warehouse')) {
            $data['warehouse'] = $this->warehouse->present();
        }
        if ($this->relationLoaded('product')) {
            $data['product'] = $this->product->present();
        }

        return $data;
    }
}
