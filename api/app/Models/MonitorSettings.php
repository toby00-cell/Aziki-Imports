<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Model;

class MonitorSettings extends Model
{
    use BelongsToBusiness;

    protected $table = 'monitor_settings';

    protected $primaryKey = 'business_id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['business_id', 'discount_percent', 'big_amount', 'opens', 'closes', 'after_hours', 'daily_summary'];

    protected function casts(): array
    {
        return ['after_hours' => 'boolean', 'daily_summary' => 'boolean'];
    }

    public function present(): array
    {
        return ['discountPercent' => (int) $this->discount_percent, 'bigAmount' => (int) $this->big_amount, 'opens' => $this->opens,
            'closes' => $this->closes, 'afterHours' => (bool) $this->after_hours, 'dailySummary' => (bool) $this->daily_summary];
    }
}
