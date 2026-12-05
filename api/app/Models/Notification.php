<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['type', 'message', 'read', 'target_user_id', 'request_id'];

    protected function casts(): array
    {
        return ['read' => 'boolean'];
    }

    /** Owners and managers see general notifications and their own; staff only their own. */
    public function scopeVisibleTo(Builder $query, User $user, string $role): void
    {
        $query->where(function (Builder $q) use ($user, $role) {
            $q->where('target_user_id', $user->id);
            if ($role !== 'STAFF') {
                $q->orWhereNull('target_user_id');
            }
        });
    }

    public function present(): array
    {
        return [
            'id' => $this->id, 'type' => $this->type, 'message' => $this->message, 'read' => (bool) $this->read,
            'timestamp' => $this->created_at->toIso8601String(), 'targetUserId' => $this->target_user_id,
            'requestId' => $this->request_id,
        ];
    }
}
