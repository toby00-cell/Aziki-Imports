<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'name', 'sku', 'unit', 'price', 'cost_price', 'category', 'description', 'image', 'low_stock_threshold', 'published'];

    /** Same shape the web app already expects. */
    public function present(): array
    {
        return [
            'id' => $this->id, 'name' => $this->name, 'unit' => $this->unit, 'price' => (int) $this->price,
            'category' => $this->category, 'description' => $this->description ?? '', 'image' => $this->image ?? '',
            'lowStockThreshold' => (int) $this->low_stock_threshold,
        ];
    }
}
