<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Activity extends Model
{
    use BelongsToBusiness, HasUlids;

    public $timestamps = false;

    protected $table = 'activity_log';

    protected $fillable = ['business_id', 'user_id', 'user_name', 'type', 'summary', 'amount', 'watch', 'ref', 'created_at'];

    protected function casts(): array
    {
        return ['watch' => 'boolean', 'created_at' => 'datetime'];
    }

    public function present(): array
    {
        return ['id' => $this->id, 'type' => $this->type, 'summary' => $this->summary, 'amount' => $this->amount,
            'watch' => (bool) $this->watch, 'ref' => $this->ref, 'userId' => $this->user_id, 'userName' => $this->user_name,
            'at' => $this->created_at->toIso8601String()];
    }
}
