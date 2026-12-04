<?php

namespace App\Support;

use App\Models\Membership;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class Session
{
    public static function start(User $user): array
    {
        $token = $user->createToken('session', ['*'], now()->addDays(30))->plainTextToken;

        return ['token' => $token, 'user' => self::user($user)];
    }

    public static function user(User $user, ?Membership $current = null): array
    {
        $memberships = $user->memberships()->with('business')->orderBy('created_at')->orderBy('id')->get();
        $current ??= $memberships->first();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $current?->role,
            'businessId' => $current?->business_id,
            'warehouseIds' => $current?->role === 'STAFF'
                ? DB::table('warehouse_staff')->where('business_id', $current->business_id)->where('user_id', $user->id)->pluck('warehouse_id')->all()
                : [],
            'businesses' => $memberships->map(fn ($m) => ['id' => $m->business_id, 'name' => $m->business->name, 'role' => $m->role])->all(),
        ];
    }
}
