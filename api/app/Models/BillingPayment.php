<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class BillingPayment extends Model
{
    use HasUlids;

    protected $fillable = ['business_id', 'reference', 'plan', 'interval', 'type', 'amount', 'status', 'paid_at', 'failure'];

    protected function casts(): array
    {
        return ['amount' => 'integer', 'paid_at' => 'datetime'];
    }
}
