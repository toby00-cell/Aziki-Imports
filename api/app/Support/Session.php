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

        // Team members' sign-ins go in the owner's activity feed. The owner's own are not news.
        try {
            $first = $user->memberships()->orderBy('created_at')->orderBy('id')->first();
            if ($first && $first->role !== 'OWNER_ADMIN') {
                app(CurrentBusiness::class)->runFor($first->business_id, fn () => Monitor::login($user, $first->role));
            }
        } catch (\Throwable $e) {
            report($e);
        }

        return ['token' => $token, 'user' => self::user($user)];
    }

    /** What the app needs to know to hide or explain things the plan doesn't include. */
    private static function plan(string $businessId): array
    {
        $plan = Plans::of($businessId);

        return ['id' => $plan['plan'], 'name' => $plan['name'], 'status' => $plan['status'],
            'requests' => (bool) $plan['rules']['requests'], 'advanced' => (bool) $plan['rules']['advanced'],
            'invoices' => (bool) $plan['rules']['invoices'],
            'activity' => (bool) $plan['rules']['activity'], 'alerts' => (bool) $plan['rules']['alerts']];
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
            'plan' => $current ? self::plan($current->business_id) : null,
            'businesses' => $memberships->map(fn ($m) => ['id' => $m->business_id, 'name' => $m->business->name, 'role' => $m->role])->all(),
        ];
    }
}
