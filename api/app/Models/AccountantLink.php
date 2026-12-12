<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class AccountantLink extends Model
{
    use BelongsToBusiness, HasUlids;

    public const PRINT = '_print';

    protected $fillable = ['business_id', 'label', 'token_hash', 'expires_at', 'revoked_at', 'last_viewed_at', 'views', 'created_by_id'];

    protected function casts(): array
    {
        return ['expires_at' => 'datetime', 'revoked_at' => 'datetime', 'last_viewed_at' => 'datetime', 'views' => 'integer'];
    }

    public static function hash(string $token): string
    {
        return hash('sha256', $token);
    }

    public function active(): bool
    {
        return $this->revoked_at === null && ($this->expires_at === null || $this->expires_at->isFuture());
    }

    public function present(): array
    {
        return ['id' => $this->id, 'label' => $this->label, 'expiresAt' => $this->expires_at?->toIso8601String(), 'active' => $this->active(),
            'revoked' => $this->revoked_at !== null, 'lastViewedAt' => $this->last_viewed_at?->toIso8601String(), 'views' => $this->views,
            'createdAt' => $this->created_at?->toIso8601String()];
    }
}
