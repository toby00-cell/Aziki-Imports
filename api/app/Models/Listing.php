<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Listing extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'name', 'slug', 'category', 'description', 'details', 'item_condition',
        'warranty', 'fulfilment', 'lead_days', 'visible'];

    protected function casts(): array
    {
        return ['visible' => 'boolean', 'lead_days' => 'integer'];
    }

    /** The shape the owner's app uses. */
    public function present(Collection $variants, Collection $photos, Collection $stock): array
    {
        return [
            'id' => $this->id, 'name' => $this->name, 'slug' => $this->slug, 'category' => $this->category,
            'description' => $this->description ?? '', 'details' => $this->details ?? '', 'condition' => $this->item_condition,
            'warranty' => $this->warranty, 'fulfilment' => $this->fulfilment ?? 'IN_STOCK', 'leadDays' => $this->lead_days,
            'visible' => $this->visible ?? true,
            'variants' => $variants->map(fn (Product $p) => $p->present(true) + ['stock' => (int) ($stock[$p->id] ?? 0)])->values(),
            'photos' => $photos->map(fn (ListingPhoto $p) => $p->present())->values(),
        ];
    }
}
