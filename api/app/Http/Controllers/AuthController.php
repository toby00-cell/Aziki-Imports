<?php

namespace App\Http\Controllers;

use App\Models\Business;
use App\Models\LoginChallenge;
use App\Models\Membership;
use App\Models\TrustedDevice;
use App\Models\User;
use App\Support\CurrentBusiness;
use App\Support\LoginCodes;
use App\Support\Referrals;
use App\Support\Passwords;
use App\Support\Presets;
use App\Support\Session;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    private function throttle(string $key, int $max): void
    {
        abort_if(RateLimiter::tooManyAttempts($key, $max), 429, 'Too many attempts. Try again in 15 minutes.');
        RateLimiter::hit($key, 900);
    }

    /** Creates a user and their business. Signing in still needs the emailed code. */
    public function register(Request $request): JsonResponse
    {
        $this->throttle('register:'.$request->ip(), 5);
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'businessName' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => Passwords::rules(),
            'deviceId' => ['required', 'string', 'max:200'],
            'businessType' => ['sometimes', 'nullable', Rule::in(Presets::keys())],
        ]);

        $user = DB::transaction(function () use ($data, $request) {
            $user = User::create(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);
            $business = Business::create([
                'name' => $data['businessName'],
                'slug' => (Str::slug($data['businessName']) ?: 'store').'-'.Str::lower(Str::random(6)),
                'business_type' => $data['businessType'] ?? null,
            ]);
            Membership::create(['business_id' => $business->id, 'user_id' => $user->id, 'role' => 'OWNER_ADMIN']);
            Referrals::attach($business->id, $request->input('ref')); // unvalidated on purpose: a bad code must never stop a sign-up

            return $user;
        });

        return response()->json(LoginCodes::send($user, $data['deviceId']), 201);
    }

    public function startLogin(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'max:200'],
            'deviceId' => ['required', 'string', 'max:200'],
        ]);
        $email = Str::lower(trim($data['email']));
        $this->throttle('login:'.$request->ip().':'.$email, 8);
        $this->throttle('login-ip:'.$request->ip(), 30);

        $user = User::where('email', $email)->first();
        abort_unless($user && Hash::check($data['password'], $user->password), 401, 'Invalid credentials');
        abort_if(Passwords::isPublished($data['password']), 403, 'This password is publicly known and has been disabled.');

        $device = LoginCodes::hash($data['deviceId']);
        if ($user->owner_device_hash && $user->owner_device_hash !== $device
            && $user->memberships()->where('role', 'OWNER_ADMIN')->exists()) {
            return response()->json(['error' => 'Owner access is locked to a registered device.', 'locked' => true], 403);
        }

        if (TrustedDevice::where('user_id', $user->id)->where('device_hash', $device)->exists()) {
            return response()->json(['trusted' => true] + Session::start($user));
        }

        return response()->json(LoginCodes::send($user, $data['deviceId']));
    }

    public function verifyCode(Request $request): JsonResponse
    {
        $this->throttle('verify:'.$request->ip(), 30);
        $data = $request->validate([
            'challengeId' => ['required', 'string', 'max:32'],
            'code' => ['required', 'string', 'max:10'],
            'deviceId' => ['required', 'string', 'max:200'],
            'rememberDevice' => ['sometimes', 'boolean'],
        ]);
        $device = LoginCodes::hash($data['deviceId']);

        // Errors are returned, not thrown, so the attempt count is committed.
        $result = DB::transaction(function () use ($data, $device) {
            $challenge = LoginChallenge::whereKey($data['challengeId'])->lockForUpdate()->first();
            if (! $challenge || $challenge->expires_at->isPast() || $challenge->attempts >= 5 || $challenge->device_hash !== $device) {
                return 'Verification session expired. Start again.';
            }
            if (! hash_equals($challenge->code_hash, LoginCodes::hash(trim($data['code'])))) {
                $challenge->increment('attempts');

                return $challenge->attempts >= 5 ? 'Too many wrong codes. Start again.' : 'Incorrect verification code';
            }

            $user = User::whereKey($challenge->user_id)->lockForUpdate()->firstOrFail();
            $challenge->delete();

            $isOwner = $user->memberships()->where('role', 'OWNER_ADMIN')->exists();
            $user->forceFill([
                'email_verified_at' => $user->email_verified_at ?? now(),
                'owner_device_hash' => $user->owner_device_hash ?? ($isOwner ? $device : null),
            ])->save();

            if ($data['rememberDevice'] ?? false) {
                TrustedDevice::firstOrCreate(['user_id' => $user->id, 'device_hash' => $device]);
            }

            return $user;
        });

        if (is_string($result)) {
            return response()->json(['error' => $result], 401);
        }

        return response()->json(Session::start($result));
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(Session::user($request->user(), app(CurrentBusiness::class)->membership()));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['ok' => true]);
    }
}
