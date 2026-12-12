<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Expense extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'spent_on', 'amount', 'category', 'payee', 'note', 'bill_id', 'recorded_by_id'];

    protected function casts(): array
    {
        return ['spent_on' => 'date:Y-m-d', 'amount' => 'integer'];
    }

    public function present(): array
    {
        return ['id' => $this->id, 'spentOn' => $this->spent_on->toDateString(), 'amount' => $this->amount, 'category' => $this->category,
            'payee' => $this->payee, 'note' => $this->note, 'fromBill' => $this->bill_id !== null];
    }
}
