<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class ImportShipment extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['supplier_ref', 'recorded_by_id'];

    public function present(): array
    {
        return [
            'id' => $this->id, 'date' => $this->created_at->toIso8601String(),
            'supplierRef' => $this->supplier_ref, 'recordedById' => $this->recorded_by_id,
        ];
    }
}
