<?php

namespace App\Http\Controllers;

use App\Models\Invite;
use App\Models\Membership;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\CurrentBusiness;
use App\Support\Passwords;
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

        return response()->json($members->sortBy('user.name')->values()->map(fn ($m) => [
            'id' => $m->user_id, 'name' => $m->user->name, 'email' => $m->user->email, 'role' => $m->role,
            'createdAt' => $m->created_at->toIso8601String(),
            'warehouses' => ($assigned[$m->user_id] ?? collect())->map(fn ($row) => $warehouses[$row->warehouse_id]->present())->values(),
        ]));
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
        DB::transaction(function () use ($data, $token) {
            Invite::where('email', $data['email'])->whereNull('accepted_at')->delete();
            Invite::create([
                'email' => $data['email'], 'role' => $data['role'], 'warehouse_ids' => $data['warehouseIds'],
                'token_hash' => hash('sha256', $token), 'expires_at' => now()->addDays(3),
            ]);
        });

        $link = rtrim((string) config('stockwise.frontend_url'), '/').'/accept-invite?token='.$token;
        $business = $this->current->membership()->business->name;
        Mail::raw("You've been invited to join {$business} on StockWise:\n\n{$link}\n\nThe link expires in 3 days.", function ($m) use ($data) {
            $m->to($data['email'])->subject('Your StockWise invitation');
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

        DB::transaction(function () use ($request, $data) {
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

            Membership::firstOrCreate(['business_id' => $invite->business_id, 'user_id' => $user->id], ['role' => $invite->role]);
            if ($invite->role === 'STAFF') {
                $ids = DB::table('warehouses')->where('business_id', $invite->business_id)->whereIn('id', $invite->warehouse_ids ?? [])->pluck('id');
                DB::table('warehouse_staff')->insertOrIgnore($ids->map(fn ($id) => [
                    'business_id' => $invite->business_id, 'user_id' => $user->id, 'warehouse_id' => $id,
                ])->all());
            }
            $invite->forceFill(['accepted_at' => now()])->save();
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
    public function remove(string $userId): JsonResponse
    {
        $membership = Membership::where('business_id', $this->current->id())->where('user_id', $userId)->firstOrFail();
        abort_if($membership->role === 'OWNER_ADMIN', 403, 'The owner cannot be removed');
        abort_if($membership->role === 'MANAGER' && $this->current->role() !== 'OWNER_ADMIN', 403, 'Only the owner can remove managers');
        $membership->delete(); // warehouse assignments cascade

        return response()->json(['ok' => true]);
    }
}
