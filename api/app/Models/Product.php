<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'name', 'sku', 'unit', 'price', 'cost_price', 'category', 'description', 'image',
        'low_stock_threshold', 'published', 'listing_id', 'size', 'colour', 'colour_hex', 'wholesale_price', 'expires_on'];

    protected function casts(): array
    {
        return ['published' => 'boolean', 'expires_on' => 'date:Y-m-d'];
    }

    /** Same shape the web app already expects. Cost price is only for owners and managers. */
    public function present(bool $withCost = false): array
    {
        $data = [
            'id' => $this->id, 'name' => $this->name, 'sku' => $this->sku, 'unit' => $this->unit, 'price' => (int) $this->price, 'wholesalePrice' => $this->wholesale_price === null ? null : (int) $this->wholesale_price,
            'category' => $this->category, 'description' => $this->description ?? '', 'image' => $this->image ?? '',
            'lowStockThreshold' => (int) $this->low_stock_threshold, 'published' => $this->published ?? true,
            'expiresOn' => $this->expires_on?->toDateString(), 'listingId' => $this->listing_id, 'size' => $this->size, 'colour' => $this->colour, 'colourHex' => $this->colour_hex,
        ];
        if ($withCost) {
            $data['costPrice'] = $this->cost_price === null ? null : (int) $this->cost_price;
        }

        return $data;
    }
}
