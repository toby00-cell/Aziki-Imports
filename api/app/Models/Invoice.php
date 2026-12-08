<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Invoice extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'number', 'token', 'status', 'customer_id', 'customer_name', 'customer_phone', 'customer_email',
        'customer_address', 'subtotal', 'discount', 'vat_rate_bp', 'vat_amount', 'total', 'paid_total', 'due_date', 'note', 'stock_out',
        'warehouse_id', 'created_by_id', 'sent_at', 'paid_at', 'voided_at', 'void_reason'];

    protected function casts(): array
    {
        return ['subtotal' => 'integer', 'discount' => 'integer', 'vat_rate_bp' => 'integer', 'vat_amount' => 'integer', 'total' => 'integer',
            'paid_total' => 'integer', 'due_date' => 'date', 'stock_out' => 'boolean', 'sent_at' => 'datetime', 'paid_at' => 'datetime',
            'voided_at' => 'datetime'];
    }

    public function balance(): int
    {
        return max(0, $this->total - $this->paid_total);
    }

    /** DRAFT, VOID, PAID, PART_PAID, OVERDUE or SENT (sent and nothing paid yet). Overdue is worked out from the date. */
    public function state(): string
    {
        return match (true) {
            $this->status === 'DRAFT' => 'DRAFT',
            $this->status === 'VOID' => 'VOID',
            $this->balance() === 0 => 'PAID',
            $this->due_date !== null && $this->due_date->endOfDay()->isPast() => 'OVERDUE',
            $this->paid_total > 0 => 'PART_PAID',
            default => 'SENT',
        };
    }

    public function present(?Collection $items = null, ?Collection $payments = null): array
    {
        $data = [
            'id' => $this->id, 'number' => $this->number, 'status' => $this->status, 'state' => $this->state(),
            'customerId' => $this->customer_id, 'customerName' => $this->customer_name, 'customerPhone' => $this->customer_phone,
            'customerEmail' => $this->customer_email, 'customerAddress' => $this->customer_address,
            'subtotal' => $this->subtotal, 'discount' => $this->discount, 'vatRateBp' => $this->vat_rate_bp, 'vatAmount' => $this->vat_amount,
            'total' => $this->total, 'paid' => $this->paid_total, 'balance' => $this->balance(),
            'dueDate' => $this->due_date?->toDateString(), 'note' => $this->note, 'stockOut' => $this->stock_out,
            'warehouseId' => $this->warehouse_id, 'createdAt' => $this->created_at->toIso8601String(),
            'sentAt' => $this->sent_at?->toIso8601String(), 'paidAt' => $this->paid_at?->toIso8601String(),
            'voidReason' => $this->void_reason, 'url' => $this->status === 'DRAFT' ? null : route('invoice.show', $this->token),
        ];
        if ($items) {
            $data['items'] = $items->map(fn (InvoiceItem $i) => $i->present())->values();
        }
        if ($payments) {
            $data['payments'] = $payments->map(fn (InvoicePayment $p) => $p->present())->values();
        }

        return $data;
    }
}
