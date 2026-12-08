<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class InvoicePayment extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'invoice_id', 'amount', 'method', 'status', 'reference', 'paid_on', 'note', 'recorded_by_id'];

    protected function casts(): array
    {
        return ['amount' => 'integer', 'paid_on' => 'date'];
    }

    public function present(): array
    {
        return ['id' => $this->id, 'amount' => $this->amount, 'method' => $this->method, 'status' => $this->status,
            'paidOn' => $this->paid_on?->toDateString(), 'note' => $this->note];
    }
}
