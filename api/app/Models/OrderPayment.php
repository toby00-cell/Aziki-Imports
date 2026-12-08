<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/** Every payment we have asked Paystack for, so a late one is still matched. */
class OrderPayment extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'order_id', 'reference', 'paid_at'];

    protected function casts(): array
    {
        return ['paid_at' => 'datetime'];
    }
}
