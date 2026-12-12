<?php

namespace App\Support;

use App\Models\Business;
use App\Models\Notification;
use App\Models\Referral;
use App\Models\Subscription;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

/**
 * Business refers business. Nothing is given for a sign-up alone: the referred business has to pay for a plan
 * first, so a reward is always backed by real money. Then both get the same number of days.
 */
class Referrals
{
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I

    /** Anything that is not a code comes out as an empty string. */
    public static function normalize(mixed $code): string
    {
        if (! is_string($code)) {
            return '';
        }

        return substr(strtoupper(preg_replace('/[^A-Za-z0-9]/', '', substr($code, 0, 100))), 0, 12);
    }

    /** The business's own code, made the first time it is asked for. */
    public static function codeFor(string $businessId): string
    {
        $existing = Business::whereKey($businessId)->value('referral_code');
        if ($existing) {
            return $existing;
        }
        for ($i = 0; $i < 8; $i++) {
            $code = '';
            for ($c = 0; $c < 8; $c++) {
                $code .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
            }
            try {
                $updated = Business::whereKey($businessId)->whereNull('referral_code')->update(['referral_code' => $code]);
            } catch (QueryException) {
                continue; // that code is taken; try another
            }

            return $updated ? $code : (string) Business::whereKey($businessId)->value('referral_code');
        }
        abort(503, 'Could not make a referral code. Try again.');
    }

    private static function tell(string $businessId, string $message): void
    {
        app(CurrentBusiness::class)->runFor($businessId, function () use ($message) {
            $owners = DB::table('memberships')->where('business_id', app(CurrentBusiness::class)->id())->where('role', 'OWNER_ADMIN')->pluck('user_id');
            foreach ($owners as $ownerId) {
                Notification::create(['type' => 'BILLING', 'message' => $message, 'target_user_id' => $ownerId]);
            }
        });
    }

    /** Called when a business is created. A wrong or empty code is ignored: it must never block a sign-up. */
    public static function attach(string $newBusinessId, mixed $code): void
    {
        $code = self::normalize($code);
        if ($code === '') {
            return;
        }
        try {
            $referrer = Business::where('referral_code', $code)->where('id', '!=', $newBusinessId)->value('id');
            if (! $referrer) {
                return;
            }
            Referral::create(['referrer_business_id' => $referrer, 'referred_business_id' => $newBusinessId]);
            Business::whereKey($newBusinessId)->update(['referred_by_business_id' => $referrer]);
            // The name is typed by a stranger before they have paid anything: keep it short and plain.
            $name = Str::limit(trim((string) preg_replace('/[^\p{L}\p{N} \'&.-]/u', '', (string) Business::whereKey($newBusinessId)->value('name'))), 40, '…');
            self::tell($referrer, ($name !== '' ? $name : 'A business')." joined with your referral link. You both get ".config('referral.days').' days when they pay for a plan.');
        } catch (Throwable $e) {
            report($e);
        }
    }

    /** Called after a business's plan payment is confirmed. Gives the reward once, on the first one. */
    public static function reward(string $paidBusinessId): void
    {
        try {
            $result = DB::transaction(function () use ($paidBusinessId) {
                $referral = Referral::where('referred_business_id', $paidBusinessId)->where('status', 'JOINED')->lockForUpdate()->first();
                if (! $referral) {
                    return null;
                }
                $days = (int) config('referral.days');

                // The same person on both sides earns nothing.
                $owners = fn (string $id) => DB::table('memberships')->where('business_id', $id)->where('role', 'OWNER_ADMIN')->pluck('user_id');
                if ($owners($referral->referrer_business_id)->intersect($owners($paidBusinessId))->isNotEmpty()) {
                    $referral->update(['status' => 'VOID']);

                    return null;
                }

                // Lock order: the referral, then the two subscriptions by id, so rewards crossing each other cannot deadlock.
                // The referrer's lock is taken before the yearly count, so two referees paying at once cannot both read the same number.
                $ids = [$referral->referrer_business_id, $paidBusinessId];
                sort($ids);
                foreach ($ids as $id) {
                    Subscription::where('business_id', $id)->lockForUpdate()->first();
                }
                $earned = Referral::where('referrer_business_id', $referral->referrer_business_id)->where('status', 'REWARDED')
                    ->where('rewarded_at', '>=', now()->subYear())->count();
                $referrerDays = $earned < (int) config('referral.yearly_cap') ? $days : 0;
                self::grant($paidBusinessId, $days);
                if ($referrerDays > 0) {
                    self::grant($referral->referrer_business_id, $referrerDays);
                }
                $referral->update(['status' => 'REWARDED', 'referrer_days' => $referrerDays, 'referred_days' => $days, 'rewarded_at' => now()]);

                return [$referral->referrer_business_id, $days, $referrerDays];
            });
            if ($result) {
                [$referrer, $days, $referrerDays] = $result;
                self::tell($paidBusinessId, "Thanks for joining through a referral: {$days} extra days were added to your plan.");
                if ($referrerDays > 0) {
                    self::tell($referrer, "A business you referred just paid for a plan. {$referrerDays} days were added to yours.");
                }
            }
        } catch (Throwable $e) {
            report($e); // a reward problem must never undo a payment
        }
    }

    /** Adds days to whatever the business has: a trial, a running plan, or a month of Starter if it has nothing paid. */
    private static function grant(string $businessId, int $days): void
    {
        $sub = Subscription::where('business_id', $businessId)->first();
        if (! $sub) {
            Subscription::create(['business_id' => $businessId, 'plan' => 'STARTER', 'interval' => 'MONTHLY', 'status' => 'ACTIVE',
                'current_period_end' => now()->addDays($days), 'auto_renew' => false]);

            return;
        }
        if ($sub->status === 'COMPLIMENTARY') {
            return;
        }
        if ($sub->status === 'TRIALING' && $sub->trial_ends_at?->isFuture()) {
            $sub->update(['trial_ends_at' => $sub->trial_ends_at->copy()->addDays($days)]);
        } elseif (in_array($sub->status, ['ACTIVE', 'PAST_DUE'], true) && $sub->current_period_end?->isFuture()) {
            $sub->update(['current_period_end' => $sub->current_period_end->copy()->addDays($days), 'reminded_at' => null]);
        } elseif (self::isLapsingPaid($sub)) {
            // A paid plan in its grace period, or one whose renewal is only a little late: keep the plan and the card, add the days from now.
            $sub->update(['status' => 'ACTIVE', 'current_period_end' => now()->addDays($days), 'grace_ends_at' => null, 'reminded_at' => null]);
        } else {
            // Nothing paid is running. A month of Starter, no card, no automatic renewal.
            $sub->update(['plan' => 'STARTER', 'interval' => 'MONTHLY', 'status' => 'ACTIVE', 'current_period_end' => now()->addDays($days),
                'grace_ends_at' => null, 'reminded_at' => null, 'auto_renew' => false]);
        }
    }

    private static function isLapsingPaid(Subscription $sub): bool
    {
        if (Plans::state($sub)['status'] === 'GRACE') {
            return true;
        }

        return $sub->status === 'ACTIVE' && $sub->auto_renew && $sub->authorization_code && $sub->current_period_end?->greaterThan(now()->subDays(3));
    }

    /** What the owner sees on the Referral page. */
    public static function summary(string $businessId): array
    {
        $code = self::codeFor($businessId);
        $rows = Referral::where('referrer_business_id', $businessId)->orderByDesc('id')->get();
        $names = Business::whereIn('id', $rows->pluck('referred_business_id'))->pluck('name', 'id');

        return [
            'code' => $code,
            'link' => rtrim((string) config('stockwise.frontend_url'), '/').'/register?ref='.$code,
            'days' => (int) config('referral.days'),
            'joined' => $rows->count(),
            'rewarded' => $rows->where('status', 'REWARDED')->count(),
            'daysEarned' => (int) $rows->sum('referrer_days'),
            // Other businesses' names are shown cut short: they agreed to use your link, not to be listed.
            'people' => $rows->map(fn ($r) => [
                'name' => Str::limit((string) ($names[$r->referred_business_id] ?? ''), 3, '…'),
                'status' => $r->status === 'REWARDED' ? 'PAID' : ($r->status === 'VOID' ? 'VOID' : 'JOINED'),
                'at' => $r->created_at->toIso8601String(),
            ])->values(),
        ];
    }
}
