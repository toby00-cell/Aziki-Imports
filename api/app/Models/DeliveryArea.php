<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class DeliveryArea extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'name', 'fee', 'position'];

    public function present(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'fee' => (int) $this->fee];
    }
}
