<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class InvoiceItem extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'invoice_id', 'product_id', 'description', 'quantity', 'unit_price', 'total'];

    public function present(): array
    {
        return ['id' => $this->id, 'productId' => $this->product_id, 'description' => $this->description,
            'quantity' => (int) $this->quantity, 'unitPrice' => (int) $this->unit_price, 'total' => (int) $this->total];
    }
}
