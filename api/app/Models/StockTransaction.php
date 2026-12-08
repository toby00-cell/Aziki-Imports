<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use App\Models\Concerns\PresentsPeople;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** The permanent stock log. Nothing in the app updates or deletes these rows. */
class StockTransaction extends Model
{
    use BelongsToBusiness, HasUlids, PresentsPeople;

    protected $fillable = ['warehouse_id', 'product_id', 'direction', 'quantity', 'reason', 'source',
        'recorded_by_id', 'requested_by_id', 'approved_by_id', 'receipt_image', 'request_id', 'client_ref', 'order_id', 'invoice_id'];

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by_id');
    }

    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by_id');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by_id');
    }

    public function present(): array
    {
        $data = [
            'id' => $this->id, 'date' => $this->created_at->toIso8601String(),
            'warehouseId' => $this->warehouse_id, 'productId' => $this->product_id,
            'direction' => $this->direction, 'quantity' => (int) $this->quantity,
            'reason' => $this->reason, 'source' => $this->source,
            'recordedById' => $this->recorded_by_id, 'requestedById' => $this->requested_by_id,
            'approvedById' => $this->approved_by_id, 'receiptImage' => $this->receipt_image,
            'requestId' => $this->request_id, 'orderId' => $this->order_id,
        ];
        foreach (['recordedBy', 'requestedBy', 'approvedBy'] as $relation) {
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
