<?php

namespace App\Support;

use App\Models\BillingPayment;
use App\Models\Notification;
use App\Models\Subscription;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Taking money for plans. A plan changes only here, and only after Paystack has
 * confirmed the payment with us directly: the browser's word or a webhook's body
 * is never enough on its own.
 */
class Billing
{
    private const RANK = ['FREE' => 0, 'STARTER' => 1, 'BUSINESS' => 2];

    public static function price(string $plan, string $interval): int
    {
        return (int) config("plans.plans.{$plan}.price.{$interval}");
    }

    private static function tell(string $businessId, string $message): void
    {
        app(CurrentBusiness::class)->runFor($businessId, fn () => Notification::create(['type' => 'BILLING', 'message' => $message]));
    }

    /** Opens a Paystack payment for a plan and returns the page to send the owner to. */
    public static function start(string $businessId, string $email, string $plan, string $interval): string
    {
        abort_unless(Paystack::configured(), 503, 'Paying online is not set up yet.');
        abort_unless(self::price($plan, $interval) > 0, 422, 'Choose Starter or Business, monthly or yearly.');

        abort_if(Subscription::where('business_id', $businessId)->value('status') === 'COMPLIMENTARY', 422, 'This business has the Business plan free of charge. Nothing to pay.');
        $now = Plans::of($businessId);
        abort_if(in_array($now['status'], ['ACTIVE', 'PAST_DUE', 'GRACE'], true) && self::RANK[$plan] < self::RANK[$now['plan']],
            422, "Your {$now['name']} plan runs until ".$now['endsAt']?->format('j M Y').'. Turn off renewal, then pick '
                .config("plans.plans.{$plan}.name").' once it has ended.');

        $reference = 'SB-'.Str::lower((string) Str::ulid());
        $payment = BillingPayment::create(['business_id' => $businessId, 'reference' => $reference, 'plan' => $plan,
            'interval' => $interval, 'type' => 'CHECKOUT', 'amount' => self::price($plan, $interval)]);

        return app(Paystack::class)->checkout($payment->amount, $email, $reference,
            rtrim((string) config('stockwise.frontend_url'), '/').'/admin/billing');
    }

    /** Asks Paystack what happened to a plan payment and applies it. Safe to repeat. */
    public static function confirm(string $reference): ?BillingPayment
    {
        $payment = BillingPayment::where('reference', $reference)->first();
        if (! $payment) {
            return null;
        }
        if ($payment->status === 'PAID') {
            return $payment;
        }

        $data = app(Paystack::class)->verify($reference);
        if (($data['status'] ?? null) !== 'success') {
            return $payment;
        }
        if (($data['currency'] ?? null) !== 'NGN' || (int) ($data['amount'] ?? 0) < $payment->amount) {
            Log::warning('Plan payment does not match', ['reference' => $reference]);

            return $payment;
        }

        return self::apply($payment->id, $data);
    }

    private static function apply(string $paymentId, array $data): BillingPayment
    {
        $applied = DB::transaction(function () use ($paymentId, $data) {
            $payment = BillingPayment::whereKey($paymentId)->lockForUpdate()->firstOrFail();
            if ($payment->status === 'PAID') {
                return [$payment, null];
            }
            $sub = Subscription::where('business_id', $payment->business_id)->lockForUpdate()->first()
                ?? new Subscription(['business_id' => $payment->business_id]);

            // Paying the same plan again adds time on the end; moving up starts a fresh period now.
            $running = $sub->exists && in_array($sub->status, ['ACTIVE', 'PAST_DUE'], true) && $sub->current_period_end?->isFuture();
            $extends = $running && $sub->plan === $payment->plan;
            // A lower plan paid for while a higher one is running (two checkouts left open) adds time to the higher one. Nothing is lost.
            $keepsHigher = $running && self::RANK[$payment->plan] < self::RANK[$sub->plan];
            $start = ($extends || $keepsHigher) ? $sub->current_period_end->copy() : now();
            $end = $payment->interval === 'YEARLY' ? $start->copy()->addYearNoOverflow() : $start->copy()->addMonthNoOverflow();

            $sub->fill(['status' => 'ACTIVE', 'current_period_end' => $end, 'grace_ends_at' => null, 'reminded_at' => null]);
            if (! $keepsHigher) {
                $sub->fill(['plan' => $payment->plan, 'interval' => $payment->interval]);
            }

            // A card that can be charged again lets the plan renew by itself.
            $auth = (array) ($data['authorization'] ?? []);
            if ($payment->type === 'CHECKOUT') {
                if (! empty($auth['reusable']) && ! empty($auth['authorization_code'])) {
                    $sub->fill(['authorization_code' => $auth['authorization_code'],
                        'authorization_email' => $data['customer']['email'] ?? null,
                        'card_last4' => isset($auth['last4']) ? substr((string) $auth['last4'], -4) : null,
                        'card_brand' => isset($auth['brand']) ? Str::limit(trim((string) $auth['brand']), 30, '') : null,
                        'auto_renew' => $sub->authorization_code ? $sub->auto_renew : true]); // a deliberate "off" stays off
                } elseif (! $sub->authorization_code) {
                    $sub->auto_renew = false;
                }
            }
            $sub->save();
            $payment->update(['status' => 'PAID', 'paid_at' => now(), 'failure' => null]);

            return [$payment, $end];
        });

        [$payment, $end] = $applied;
        if ($end) {
            $name = config("plans.plans.{$payment->plan}.name");
            self::tell($payment->business_id, "{$name} plan is active until {$end->format('j M Y')}. Payment received: ".Money::format($payment->amount).'.');
            if ($payment->type === 'CHECKOUT') {
                Referrals::reward($payment->business_id); // only the first paid plan of a referred business earns anything
            }
        }

        return $payment;
    }

    /** Charges the saved card for the next period of one subscription. */
    public static function renew(string $subscriptionId): void
    {
        // A charge Paystack hadn't finished with is settled first. One that never arrived is dropped after three days.
        $sub = Subscription::find($subscriptionId);
        foreach (BillingPayment::where('business_id', $sub?->business_id)->where('type', 'RENEWAL')->where('status', 'PENDING')->get() as $old) {
            try {
                self::confirm($old->reference);
            } catch (PaystackFailure $e) {
                report($e);
            }
            if ($old->fresh()->status === 'PENDING' && $old->created_at->lt(now()->subDays(3))) {
                self::failed($subscriptionId, $old->id, 'Never completed');
            }
        }

        $claimed = DB::transaction(function () use ($subscriptionId) {
            $sub = Subscription::whereKey($subscriptionId)->lockForUpdate()->first();
            if (! $sub || ! $sub->auto_renew || ! $sub->authorization_code || ! in_array($sub->status, ['ACTIVE', 'PAST_DUE'], true)
                || ! $sub->current_period_end || $sub->current_period_end->isAfter(now()->addDay())) {
                return null;
            }
            if ($sub->status === 'PAST_DUE' && ! $sub->grace_ends_at?->isFuture()) {
                $sub->update(['status' => 'EXPIRED']); // the grace ran out: the business is on Free limits now

                return null;
            }
            // One attempt a day: a second run, or a slow first one, must not charge twice.
            $recent = BillingPayment::where('business_id', $sub->business_id)->where('type', 'RENEWAL')
                ->where(fn ($q) => $q->where('status', 'PENDING')->orWhere(fn ($q) => $q->where('status', 'PAID')->where('created_at', '>', now()->subHours(20))))->exists();
            if ($recent) {
                return null;
            }

            return [$sub, BillingPayment::create(['business_id' => $sub->business_id, 'reference' => 'SB-'.Str::lower((string) Str::ulid()),
                'plan' => $sub->plan, 'interval' => $sub->interval, 'type' => 'RENEWAL', 'amount' => self::price($sub->plan, $sub->interval)])];
        });
        if (! $claimed) {
            return;
        }
        [$sub, $payment] = $claimed;

        try {
            $data = app(Paystack::class)->chargeAuthorization($payment->amount, (string) $sub->authorization_email,
                (string) $sub->authorization_code, $payment->reference);
        } catch (PaystackFailure $e) {
            report($e);
            // The reply may have been lost after Paystack charged the card. Ask before calling it a failure.
            try {
                if (self::confirm($payment->reference)?->status === 'PAID') {
                    return;
                }
            } catch (PaystackFailure) {
            }
            self::failed($sub->id, $payment->id, $e->getMessage());

            return;
        }

        $status = $data['status'] ?? null;
        if ($status === 'success' && ($data['currency'] ?? null) === 'NGN' && (int) ($data['amount'] ?? 0) >= $payment->amount) {
            self::apply($payment->id, $data);
        } elseif ($status !== 'success' && ! in_array($status, ['pending', 'ongoing', 'processing', 'queued'], true)) {
            self::failed($sub->id, $payment->id, (string) ($data['gateway_response'] ?? 'The card was declined'));
        } // otherwise Paystack will tell us by webhook, and confirm() settles it
    }

    private static function failed(string $subscriptionId, string $paymentId, string $why): void
    {
        $first = DB::transaction(function () use ($subscriptionId, $paymentId, $why) {
            BillingPayment::whereKey($paymentId)->update(['status' => 'FAILED', 'failure' => Str::limit($why, 190, '')]);
            $sub = Subscription::whereKey($subscriptionId)->lockForUpdate()->firstOrFail();
            if ($sub->status !== 'ACTIVE') {
                return null;
            }
            $sub->update(['status' => 'PAST_DUE',
                'grace_ends_at' => $sub->current_period_end->copy()->addDays((int) config('plans.grace_days'))]);

            return $sub;
        });
        if ($first) {
            $name = config("plans.plans.{$first->plan}.name");
            self::tell($first->business_id, "We couldn't renew your {$name} plan. Pay again before {$first->grace_ends_at->format('j M Y')} to keep it, or the store drops to the Free plan's limits. Nothing is deleted.");
        }
    }

    /** One note, a few days before a trial or a hand-renewed plan ends. */
    public static function remind(): void
    {
        $soon = now()->addDays((int) config('plans.reminder_days'));
        $trials = Subscription::where('status', 'TRIALING')->whereNull('reminded_at')->where('trial_ends_at', '>', now())->where('trial_ends_at', '<=', $soon)->get();
        $manual = Subscription::where('status', 'ACTIVE')->whereNull('reminded_at')->where(fn ($q) => $q->where('auto_renew', false)->orWhereNull('authorization_code'))
            ->where('current_period_end', '>', now())->where('current_period_end', '<=', $soon)->get();

        foreach ($trials as $sub) {
            self::tell($sub->business_id, "Your free Business trial ends on {$sub->trial_ends_at->format('j M Y')}. Pick a plan to keep everything, or the store moves to the Free plan's limits.");
            $sub->update(['reminded_at' => now()]);
        }
        foreach ($manual as $sub) {
            self::tell($sub->business_id, 'Your '.config("plans.plans.{$sub->plan}.name")." plan ends on {$sub->current_period_end->format('j M Y')}. Pay again to keep it.");
            $sub->update(['reminded_at' => now()]);
        }
    }
}
