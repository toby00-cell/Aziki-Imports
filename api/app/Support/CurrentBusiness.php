<?php

namespace App\Support;

use App\Models\Membership;
use RuntimeException;

/** The business the current request is acting for. Set by ResolveBusiness. */
class CurrentBusiness
{
    private ?Membership $membership = null;

    public function set(?Membership $membership): void
    {
        $this->membership = $membership;
    }

    public function membership(): Membership
    {
        // Fail closed: business data can't be queried without knowing whose it is.
        return $this->membership ?? throw new RuntimeException('No current business set');
    }

    public function id(): string
    {
        return $this->membership()->business_id;
    }

    public function role(): string
    {
        return $this->membership()->role;
    }
}
