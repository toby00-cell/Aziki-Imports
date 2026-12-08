<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use App\Support\Photos;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class ListingPhoto extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'listing_id', 'path', 'colour', 'position', 'width', 'height'];

    public function present(): array
    {
        return ['id' => $this->id, 'url' => Photos::url($this->path), 'colour' => $this->colour,
            'position' => (int) $this->position, 'width' => (int) $this->width, 'height' => (int) $this->height];
    }
}
