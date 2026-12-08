<?php

namespace App\Support;

use App\Models\Membership;
use Closure;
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

    /**
     * Acts for one business where nobody is signed in: a shopper placing an
     * order, or Paystack reporting a payment. Whoever was current is restored.
     */
    public function runFor(string $businessId, Closure $work): mixed
    {
        $previous = $this->membership;
        $this->membership = new Membership(['business_id' => $businessId, 'role' => 'SHOPPER']);
        try {
            return $work();
        } finally {
            $this->membership = $previous;
        }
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
