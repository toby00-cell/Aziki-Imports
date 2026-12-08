<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/** Not tied to the signed-in business: Paystack and the scheduler read it too. */
class Subscription extends Model
{
    use HasUlids;

    protected $fillable = ['business_id', 'plan', 'interval', 'status', 'trial_ends_at', 'current_period_end', 'grace_ends_at',
        'auto_renew', 'authorization_code', 'authorization_email', 'card_last4', 'card_brand', 'reminded_at'];

    protected $hidden = ['authorization_code'];

    protected function casts(): array
    {
        return ['trial_ends_at' => 'datetime', 'current_period_end' => 'datetime', 'grace_ends_at' => 'datetime',
            'reminded_at' => 'datetime', 'auto_renew' => 'boolean'];
    }
}
