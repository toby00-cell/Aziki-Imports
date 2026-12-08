<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'order_id', 'product_id', 'name', 'quantity', 'price', 'made_to_order', 'taken'];

    protected function casts(): array
    {
        return ['quantity' => 'integer', 'price' => 'integer', 'made_to_order' => 'boolean', 'taken' => 'boolean'];
    }

    public function present(): array
    {
        return ['productId' => $this->product_id, 'name' => $this->name, 'quantity' => $this->quantity,
            'price' => $this->price, 'madeToOrder' => $this->made_to_order];
    }
}
