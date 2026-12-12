<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;

class TaxProfile extends Model
{
    use BelongsToBusiness;

    protected $primaryKey = 'business_id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['business_id', 'structure', 'vat_registered', 'pays_staff', 'withholds', 'year_end_month', 'checks', 'reminded'];

    protected function casts(): array
    {
        return ['vat_registered' => 'boolean', 'pays_staff' => 'boolean', 'withholds' => 'boolean', 'year_end_month' => 'integer', 'checks' => 'array', 'reminded' => 'array'];
    }
}
