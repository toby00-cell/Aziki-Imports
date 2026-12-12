<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Invite;
use App\Models\Membership;
use App\Models\Subscription;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\CurrentBusiness;
use App\Support\Monitor;
use App\Support\Passwords;
use App\Support\Plans;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TeamController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function warehouseRules(): array
    {
        return [
            'warehouseIds' => ['present', 'array'],
            // Only this business's warehouses can be assigned.
            'warehouseIds.*' => ['string', 'distinct', Rule::exists('warehouses', 'id')->where('business_id', $this->current->id())],
        ];
    }

    private function staffMembership(string $userId): Membership
    {
        return Membership::where('business_id', $this->current->id())->where('user_id', $userId)->where('role', 'STAFF')->firstOrFail();
    }

    public function index(): JsonResponse
    {
        $members = Membership::with('user')->where('business_id', $this->current->id())->where('role', '!=', 'OWNER_ADMIN')->get();
        $assigned = DB::table('warehouse_staff')->where('business_id', $this->current->id())->get()->groupBy('user_id');
        $warehouses = Warehouse::all()->keyBy('id');

        $lastSeen = Activity::whereIn('user_id', $members->pluck('user_id'))->groupBy('user_id')->selectRaw('user_id, MAX(created_at) AS at')->pluck('at', 'user_id');

        return response()->json($members->sortBy('user.name')->values()->map(fn ($m) => [
            'id' => $m->user_id, 'name' => $m->user->name, 'email' => $m->user->email, 'role' => $m->role,
            'createdAt' => $m->created_at->toIso8601String(),
            'lastActiveAt' => isset($lastSeen[$m->user_id]) ? \Illuminate\Support\Carbon::parse($lastSeen[$m->user_id], config('app.timezone'))->toIso8601String() : null,
            'warehouses' => ($assigned[$m->user_id] ?? collect())->map(fn ($row) => $warehouses[$row->warehouse_id]->present())->values(),
        ]));
    }

    /** Invitations that haven't been used or run out. */
    public function invites(): JsonResponse
    {
        return response()->json(Invite::whereNull('accepted_at')->where('expires_at', '>', now())->orderByDesc('id')->get()->map(fn ($i) => [
            'id' => $i->id, 'email' => $i->email, 'role' => $i->role, 'expiresAt' => $i->expires_at->toIso8601String(),
        ]));
    }

    public function revokeInvite(Request $request, string $id): JsonResponse
    {
        $invite = Invite::whereNull('accepted_at')->findOrFail($id);
        abort_if($invite->role === 'MANAGER' && $this->current->role() !== 'OWNER_ADMIN', 403, 'Only the owner can cancel a manager invitation');
        $invite->delete();
        Monitor::team($request->user()->name." cancelled the invitation for {$invite->email}", $request->user());

        return response()->json(['ok' => true]);
    }

    /** Owner only. A new manager sees every location, so their assignments are cleared; a new staff member must be given at least the ones sent. */
    public function setRole(Request $request, string $userId): JsonResponse
    {
        abort_unless($this->current->role() === 'OWNER_ADMIN', 403, 'Only the owner can change roles');
        $data = $request->validate(['role' => ['required', Rule::in(['MANAGER', 'STAFF'])], 'warehouseIds' => ['sometimes', 'array']] + [
            'warehouseIds.*' => ['string', 'distinct', Rule::exists('warehouses', 'id')->where('business_id', $this->current->id())],
        ]);
        $membership = Membership::where('business_id', $this->current->id())->where('user_id', $userId)->firstOrFail();
        abort_if($membership->role === 'OWNER_ADMIN', 403, 'The owner\'s role cannot be changed');

        DB::transaction(function () use ($membership, $userId, $data) {
            $membership->update(['role' => $data['role']]);
            DB::table('warehouse_staff')->where('business_id', $this->current->id())->where('user_id', $userId)->delete();
            if ($data['role'] === 'STAFF') {
                DB::table('warehouse_staff')->insert(array_map(fn ($id) => [
                    'business_id' => $this->current->id(), 'user_id' => $userId, 'warehouse_id' => $id,
                ], $data['warehouseIds'] ?? []));
            }
        });
        $name = (string) User::whereKey($userId)->value('name');
        Monitor::team($request->user()->name." changed {$name} to ".strtolower($data['role']), $request->user());

        return response()->json(['ok' => true]);
    }

    public function invite(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', Rule::in(['MANAGER', 'STAFF'])],
        ] + $this->warehouseRules());
        abort_if($data['role'] === 'MANAGER' && $this->current->role() !== 'OWNER_ADMIN', 403, 'Only the owner can invite managers');

        $member = Membership::where('business_id', $this->current->id())
            ->whereHas('user', fn ($q) => $q->where('email', $data['email']))->exists();
        abort_if($member, 409, 'That person is already on your team');

        $token = Str::random(48);
        // An invitation holds a place on the team, so it counts against the plan. A new one to the same address replaces the old.
        DB::transaction(function () use ($data, $token) {
            Subscription::where('business_id', $this->current->id())->lockForUpdate()->first(); // first, so the count below is fresh
            Invite::where('email', $data['email'])->whereNull('accepted_at')->delete();
            Plans::adding($this->current->id(), 'users', fn () => Invite::create([
                'email' => $data['email'], 'role' => $data['role'], 'warehouse_ids' => $data['warehouseIds'],
                'token_hash' => hash('sha256', $token), 'expires_at' => now()->addDays(3),
            ]));
        });
        Monitor::team($request->user()->name." invited {$data['email']} as ".strtolower($data['role']), $request->user());

        $link = rtrim((string) config('stockwise.frontend_url'), '/').'/accept-invite?token='.$token;
        $business = $this->current->membership()->business->name;
        Mail::raw("You've been invited to join {$business} on Thousnd Business:\n\n{$link}\n\nThe link expires in 3 days.", function ($m) use ($data) {
            $m->to($data['email'])->subject('Your Thousnd Business invitation');
        });

        return response()->json(['ok' => true], 201);
    }

    /** Public. Holding the emailed token shows the person controls that address. */
    public function accept(Request $request): JsonResponse
    {
        $key = 'invite:'.$request->ip();
        abort_if(RateLimiter::tooManyAttempts($key, 10), 429, 'Too many attempts. Try again in 15 minutes.');
        RateLimiter::hit($key, 900);

        $data = $request->validate([
            'token' => ['required', 'string', 'max:100'],
            'name' => ['required', 'string', 'max:120'],
            'password' => ['required', 'string', 'max:72'],
        ]);

        // Read before the transaction opens, so its first statement is the lock and everything after it is current.
        $business = Invite::withoutGlobalScope('business')->where('token_hash', hash('sha256', $data['token']))->value('business_id');

        DB::transaction(function () use ($request, $data, $business) {
            // Same lock order as sending an invitation (subscription, then invitation), so two requests can't wait on each other.
            if ($business) {
                Subscription::where('business_id', $business)->lockForUpdate()->first();
            }
            $invite = Invite::withoutGlobalScope('business')
                ->where('token_hash', hash('sha256', $data['token']))->lockForUpdate()->first();
            abort_unless($invite && ! $invite->accepted_at && $invite->expires_at->isFuture(), 410, 'This invitation is no longer valid');

            $user = User::where('email', $invite->email)->first();
            if ($user) {
                // Existing account: joining must not let anyone change its password.
                abort_unless(Hash::check($data['password'], $user->password), 401, 'Enter the password for your existing account');
            } else {
                $request->validate(['password' => Passwords::rules()]);
                $user = User::create(['name' => $data['name'], 'email' => $invite->email, 'password' => $data['password'], 'email_verified_at' => now()]);
            }

            // The invitation's own place is released first, so it isn't counted twice. If the plan has shrunk since, joining fails and nothing changes.
            $invite->forceFill(['accepted_at' => now()])->save();
            if (! Membership::where('business_id', $invite->business_id)->where('user_id', $user->id)->exists()) {
                Plans::adding($invite->business_id, 'users', fn () => Membership::create(
                    ['business_id' => $invite->business_id, 'user_id' => $user->id, 'role' => $invite->role]),
                    1, 'This team is full on its current plan. Ask the owner to upgrade, then use your link again.');
            }
            if ($invite->role === 'STAFF') {
                $ids = DB::table('warehouses')->where('business_id', $invite->business_id)->whereIn('id', $invite->warehouse_ids ?? [])->pluck('id');
                DB::table('warehouse_staff')->insertOrIgnore($ids->map(fn ($id) => [
                    'business_id' => $invite->business_id, 'user_id' => $user->id, 'warehouse_id' => $id,
                ])->all());
            }
        });

        return response()->json(['ok' => true]);
    }

    public function assignWarehouses(Request $request, string $userId): JsonResponse
    {
        $this->staffMembership($userId);
        $data = $request->validate($this->warehouseRules());

        DB::transaction(function () use ($userId, $data) {
            DB::table('warehouse_staff')->where('business_id', $this->current->id())->where('user_id', $userId)->delete();
            DB::table('warehouse_staff')->insert(array_map(fn ($id) => [
                'business_id' => $this->current->id(), 'user_id' => $userId, 'warehouse_id' => $id,
            ], $data['warehouseIds']));
        });

        return response()->json(['ok' => true]);
    }

    /** Removes access to this business only. History stays. */
    public function remove(Request $request, string $userId): JsonResponse
    {
        $membership = Membership::where('business_id', $this->current->id())->where('user_id', $userId)->firstOrFail();
        abort_if($membership->role === 'OWNER_ADMIN', 403, 'The owner cannot be removed');
        abort_if($membership->role === 'MANAGER' && $this->current->role() !== 'OWNER_ADMIN', 403, 'Only the owner can remove managers');
        $name = (string) User::whereKey($userId)->value('name');
        $membership->delete(); // warehouse assignments cascade
        Monitor::team($request->user()->name." removed {$name} from the team", $request->user());

        return response()->json(['ok' => true]);
    }
}
