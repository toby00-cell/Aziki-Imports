<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Business extends Model
{
    use HasUlids;

    protected $fillable = ['name', 'slug', 'currency', 'business_type'];

    protected static function booted(): void
    {
        // Every new business starts with the full Business plan, free, for the trial.
        static::created(function (Business $business) {
            Subscription::create([
                'business_id' => $business->id, 'plan' => 'BUSINESS', 'status' => 'TRIALING',
                'trial_ends_at' => now()->addDays((int) config('plans.trial_days')),
            ]);
        });
    }
}
