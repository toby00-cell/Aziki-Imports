<?php

namespace App\Models\Concerns;

use App\Models\User;

trait PresentsPeople
{
    /** The only user fields that ever leave the server alongside a record. */
    protected function person(?User $user): ?array
    {
        return $user ? ['id' => $user->id, 'name' => $user->name, 'email' => $user->email] : null;
    }
}
