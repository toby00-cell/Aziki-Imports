<?php

namespace App\Support;

use App\Models\Invite;
use App\Models\Subscription;
use Closure;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** What a business's plan allows right now. Computed from the dates, so nothing has to run to expire a plan. */
class Plans
{
    public const LABELS = ['warehouses' => 'locations', 'users' => 'people on the team', 'products' => 'products'];

    /** @return array{plan: string, status: string, endsAt: ?Carbon} */
    public static function state(?Subscription $s): array
    {
        if (! $s) {
            return ['plan' => 'FREE', 'status' => 'FREE', 'endsAt' => null];
        }
        if ($s->status === 'COMPLIMENTARY') {
            return ['plan' => 'BUSINESS', 'status' => 'COMPLIMENTARY', 'endsAt' => null];
        }
        if ($s->status === 'TRIALING') {
            return $s->trial_ends_at?->isFuture()
                ? ['plan' => 'BUSINESS', 'status' => 'TRIALING', 'endsAt' => $s->trial_ends_at]
                : ['plan' => 'FREE', 'status' => 'TRIAL_ENDED', 'endsAt' => $s->trial_ends_at];
        }
        if (in_array($s->status, ['ACTIVE', 'PAST_DUE'], true) && $s->current_period_end) {
            if ($s->current_period_end->isFuture()) {
                return ['plan' => $s->plan, 'status' => $s->status, 'endsAt' => $s->current_period_end];
            }
            if ($s->status === 'PAST_DUE' && $s->grace_ends_at?->isFuture()) {
                return ['plan' => $s->plan, 'status' => 'GRACE', 'endsAt' => $s->grace_ends_at];
            }

            return ['plan' => 'FREE', 'status' => 'EXPIRED', 'endsAt' => $s->current_period_end];
        }

        return ['plan' => 'FREE', 'status' => $s->status === 'EXPIRED' ? 'EXPIRED' : 'FREE', 'endsAt' => null];
    }

    /** The plan in force for a business, with its rules. */
    public static function of(string $businessId): array
    {
        $state = self::state(Subscription::where('business_id', $businessId)->first());

        return $state + ['name' => config("plans.plans.{$state['plan']}.name"), 'rules' => config("plans.plans.{$state['plan']}")];
    }

    public static function limit(string $businessId, string $what): ?int
    {
        return self::of($businessId)['rules']['limits'][$what];
    }

    public static function allows(string $businessId, string $feature): bool
    {
        return (bool) self::of($businessId)['rules'][$feature];
    }

    public static function lockedMessage(string $feature): string
    {
        return match ($feature) {
            'requests' => 'Staff requests and approvals are on the Starter and Business plans. Upgrade to use them.',
            'advanced' => 'This is on the Business plan. Upgrade to use it.',
            'activity' => 'The activity feed and daily summary are on the Starter and Business plans. Upgrade to see what happens while you are away.',
            'visitors' => 'The visitors page is on the Starter and Business plans. Upgrade to see who visits your website and where from. Visits are still counted meanwhile.',
            'restock' => 'Restock advice is on the Starter and Business plans. Upgrade to see what to order and when.',
            'money' => 'Expenses and bills are on the Starter and Business plans. Upgrade to keep track of where your money goes.',
            'report' => 'The monthly report and accountant links are on the Starter and Business plans. Upgrade to prepare your books in one click.',
            'tax' => 'The tax checklist and deadline reminders are on the Starter and Business plans.',
            'forecast' => 'The cash forecast is on the Business plan. Upgrade to see whether you will have enough money in the coming weeks.',
            'alerts' => 'Alerts and staff reports are on the Business plan. Upgrade to use them.',
            'invoices' => 'Invoices are on the Starter and Business plans. Upgrade to write and send them. Your existing invoices stay viewable.',
            default => 'Your plan does not include this. Upgrade to use it.',
        };
    }

    public static function templateAllowed(string $businessId, ?string $template): bool
    {
        $allowed = self::of($businessId)['rules']['templates'];

        return $allowed === null || in_array($template ?: 'MARKET', $allowed, true);
    }

    /** The template a store is shown with: the chosen one if the plan allows it, otherwise the free one. */
    public static function template(string $businessId, ?string $template): string
    {
        return self::templateAllowed($businessId, $template) ? ($template ?: 'MARKET') : 'MARKET';
    }

    public static function showsBadge(string $businessId): bool
    {
        return (bool) self::of($businessId)['rules']['badge'];
    }

    /** What the business has now, counted straight from the tables. Archived products don't count. */
    public static function used(string $businessId, string $what): int
    {
        return match ($what) {
            'products' => DB::table('products')->where('business_id', $businessId)->whereNull('archived_at')->count(),
            'warehouses' => DB::table('warehouses')->where('business_id', $businessId)->count(),
            'users' => DB::table('memberships')->where('business_id', $businessId)->count()
                + Invite::withoutGlobalScope('business')->where('business_id', $businessId)
                    ->whereNull('accepted_at')->where('expires_at', '>', now())->count(),
        };
    }

    /**
     * Runs $work only if the plan has room for $count more. Two people adding at the
     * same moment can't both take the last place: the subscription row is held meanwhile.
     */
    public static function adding(string $businessId, string $what, Closure $work, int $count = 1, ?string $message = null): mixed
    {
        return DB::transaction(function () use ($businessId, $what, $work, $count, $message) {
            Subscription::where('business_id', $businessId)->lockForUpdate()->first();
            $plan = self::of($businessId);
            $limit = $plan['rules']['limits'][$what];
            if ($limit !== null && self::used($businessId, $what) + $count > $limit) {
                abort(402, $message ?? "Your {$plan['name']} plan has room for {$limit} ".self::LABELS[$what].'. Upgrade to add more.');
            }

            return $work();
        });
    }
}
