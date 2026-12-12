<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/** Not tied to the signed-in business: it joins two of them, and billing writes it. */
class Referral extends Model
{
    use HasUlids;

    protected $fillable = ['referrer_business_id', 'referred_business_id', 'status', 'referrer_days', 'referred_days', 'rewarded_at'];

    protected function casts(): array
    {
        return ['rewarded_at' => 'datetime'];
    }
}
