<?php

namespace App\Models\Concerns;

use App\Support\CurrentBusiness;
use Illuminate\Database\Eloquent\Builder;

/**
 * Limits every query on the model to the current business. Code that really
 * must cross businesses (webhooks, imports) has to say so explicitly with
 * withoutGlobalScope('business').
 */
trait BelongsToBusiness
{
    protected static function bootBelongsToBusiness(): void
    {
        static::addGlobalScope('business', function (Builder $query) {
            $query->where($query->getModel()->getTable().'.business_id', app(CurrentBusiness::class)->id());
        });

        static::creating(function ($model) {
            $model->business_id ??= app(CurrentBusiness::class)->id();
        });
    }
}
