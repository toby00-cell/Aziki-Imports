<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Invite extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'email', 'role', 'token_hash', 'warehouse_ids', 'expires_at', 'accepted_at'];

    protected function casts(): array
    {
        return ['warehouse_ids' => 'array', 'expires_at' => 'datetime', 'accepted_at' => 'datetime'];
    }
}
