<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Allocation extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['shipment_id', 'product_id', 'warehouse_id', 'quantity'];
}
