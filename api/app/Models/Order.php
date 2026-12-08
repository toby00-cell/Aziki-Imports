<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Order extends Model
{
    use BelongsToBusiness, HasUlids;

    public const STEPS = ['NEW' => 0, 'PAID' => 1, 'PREPARING' => 2, 'READY' => 3, 'COMPLETED' => 4];

    protected $fillable = ['business_id', 'number', 'token', 'client_key', 'customer_name', 'phone', 'email', 'address',
        'payment_method', 'delivery_type', 'delivery_area', 'subtotal', 'delivery_fee', 'total', 'note',
        'payment_status', 'fulfillment_status', 'paystack_ref', 'reserved_until', 'stock_issue', 'paid_at',
        'cancelled_at', 'cancel_reason'];

    protected function casts(): array
    {
        return ['reserved_until' => 'datetime', 'paid_at' => 'datetime', 'cancelled_at' => 'datetime', 'stock_issue' => 'boolean',
            'subtotal' => 'integer', 'delivery_fee' => 'integer', 'total' => 'integer'];
    }

    public function isPaid(): bool
    {
        return $this->payment_status === 'PAID';
    }

    /** Whether the order's claim on stock still stands. */
    public function holdsStock(): bool
    {
        return $this->cancelled_at === null && ($this->isPaid() || (bool) $this->reserved_until?->isFuture());
    }

    public function present(Collection $items): array
    {
        return [
            'id' => $this->id, 'number' => $this->number, 'date' => $this->created_at->toIso8601String(),
            'customerName' => $this->customer_name, 'phone' => $this->phone, 'email' => $this->email, 'address' => $this->address,
            'paymentMethod' => $this->payment_method, 'paymentStatus' => $this->payment_status,
            'fulfillmentStatus' => $this->fulfillment_status, 'deliveryType' => $this->delivery_type,
            'deliveryArea' => $this->delivery_area, 'subtotal' => $this->subtotal, 'deliveryFee' => $this->delivery_fee,
            'total' => $this->total, 'note' => $this->note, 'stockIssue' => (bool) $this->stock_issue,
            'holdExpired' => $this->cancelled_at === null && ! $this->holdsStock() && $this->fulfillment_status === 'NEW',
            'cancelled' => $this->cancelled_at !== null, 'cancelReason' => $this->cancel_reason,
            'items' => $items->map(fn (OrderItem $i) => $i->present())->values(),
        ];
    }
}
