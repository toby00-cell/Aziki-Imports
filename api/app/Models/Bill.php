<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class Bill extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'payee', 'description', 'kind', 'amount', 'due_on', 'repeat', 'anchor_day', 'paid_on'];

    protected function casts(): array
    {
        return ['due_on' => 'date:Y-m-d', 'paid_on' => 'date:Y-m-d', 'amount' => 'integer'];
    }

    /** The date after $from for a repeating bill. A bill on the 31st falls on the last day of shorter months. */
    public static function next(string $repeat, Carbon $from, ?int $anchor): Carbon
    {
        $from = $from->copy()->startOfDay();
        if ($repeat === 'WEEKLY') {
            return $from->addDays(7);
        }
        $first = $from->copy()->startOfMonth()->addMonthsNoOverflow($repeat === 'YEARLY' ? 12 : 1);

        return $first->day(min($anchor ?: $from->day, $first->daysInMonth));
    }

    public function present(): array
    {
        return ['id' => $this->id, 'payee' => $this->payee, 'description' => $this->description, 'kind' => $this->kind, 'amount' => $this->amount,
            'dueOn' => $this->due_on->toDateString(), 'repeat' => $this->repeat, 'paidOn' => $this->paid_on?->toDateString()];
    }
}
