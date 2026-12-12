<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;

class MoneySettings extends Model
{
    use BelongsToBusiness;

    protected $table = 'money_settings';

    protected $primaryKey = 'business_id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['business_id', 'cash_on_hand', 'cash_as_of', 'min_cash', 'warned_at'];

    protected function casts(): array
    {
        return ['cash_as_of' => 'date:Y-m-d', 'warned_at' => 'datetime'];
    }

    public function present(): array
    {
        $asOf = $this->cash_as_of?->toDateString();

        return ['cashOnHand' => $this->cash_on_hand !== null ? (int) $this->cash_on_hand : null, 'asOf' => $asOf, 'minCash' => (int) $this->min_cash,
            'stale' => $asOf !== null && now('Africa/Lagos')->startOfDay()->diffInDays(\Illuminate\Support\Carbon::parse($asOf, 'Africa/Lagos'), true) > 7];
    }
}
