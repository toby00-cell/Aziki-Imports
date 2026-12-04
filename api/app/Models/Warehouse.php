<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Warehouse extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'name', 'location'];

    /** Owners and managers see every warehouse; staff only assigned ones. */
    public function scopeVisibleTo(Builder $query, User $user, string $role): void
    {
        if ($role === 'STAFF') {
            $query->whereIn('warehouses.id', DB::table('warehouse_staff')->where('user_id', $user->id)->select('warehouse_id'));
        }
    }

    public function present(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'location' => $this->location];
    }
}
