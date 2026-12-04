<?php

namespace App\Support;

use App\Models\LoginChallenge;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Throwable;

class LoginCodes
{
    public static function hash(string $value): string
    {
        return hash_hmac('sha256', $value, (string) config('app.key'));
    }

    /** Emails a code and returns the challenge the client must answer. */
    public static function send(User $user, string $deviceId): array
    {
        // The log mailer would write codes into server logs.
        abort_if(app()->isProduction() && config('mail.default') === 'log', 500, 'Email is not configured');

        $code = (string) random_int(100000, 999999);
        LoginChallenge::where('user_id', $user->id)->delete();
        $challenge = LoginChallenge::create([
            'user_id' => $user->id,
            'code_hash' => self::hash($code),
            'device_hash' => self::hash($deviceId),
            'expires_at' => now()->addMinutes(5),
        ]);

        try {
            Mail::raw("Your sign-in code is {$code}. It expires in 5 minutes.", function ($message) use ($user) {
                $message->to($user->email)->subject('Your sign-in code');
            });
        } catch (Throwable $e) {
            report($e);
            $challenge->delete();
            abort(502, "We couldn't send your sign-in code. Please try again shortly.");
        }

        [$name, $domain] = explode('@', $user->email, 2);

        return [
            'trusted' => false,
            'challengeId' => $challenge->id,
            'maskedEmail' => substr($name, 0, 2).str_repeat('•', max(1, strlen($name) - 2)).'@'.$domain,
            'expiresAt' => $challenge->expires_at->toIso8601String(),
        ];
    }
}
