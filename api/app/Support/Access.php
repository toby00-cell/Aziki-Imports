<?php

namespace App\Support;

use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;

class Access
{
    /** Validation rule: the ID must belong to the current business. */
    public static function owned(string $table): Exists
    {
        return Rule::exists($table, 'id')->where('business_id', app(CurrentBusiness::class)->id());
    }

    /** IDs of the warehouses this person may see. */
    public static function warehouseIds(User $user): array
    {
        return Warehouse::query()->visibleTo($user, app(CurrentBusiness::class)->role())->pluck('id')->all();
    }

    public static function requireWarehouse(User $user, string $warehouseId): void
    {
        abort_unless(in_array($warehouseId, self::warehouseIds($user), true), 403, 'Not assigned to this warehouse');
    }
}
