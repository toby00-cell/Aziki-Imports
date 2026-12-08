<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Support\Monitor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class MonitorController extends Controller
{
    private const TYPES = ['SALE', 'INVOICE', 'PAYMENT', 'PAYMENT_REMOVED', 'VOID', 'WITHDRAWAL', 'STOCK_IN', 'PRICE', 'LOGIN', 'TEAM', 'ORDER'];

    /** Newest first. Pass the last id you have as `before` for the next page. */
    public function feed(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['sometimes', Rule::in(self::TYPES)], 'user' => ['sometimes', 'string', 'max:32'],
            'watch' => ['sometimes', 'boolean'], 'before' => ['sometimes', 'string', 'max:32'], 'date' => ['sometimes', 'date_format:Y-m-d'],
        ]);
        $query = Activity::query()->orderByDesc('id')->limit(41);
        foreach (['type' => 'type', 'user' => 'user_id'] as $field => $column) {
            if (isset($data[$field])) {
                $query->where($column, $data[$field]);
            }
        }
        if ($data['watch'] ?? false) {
            $query->where('watch', true);
        }
        if (isset($data['date'])) {
            [$from, $to] = Monitor::day($data['date']);
            $query->where('created_at', '>=', $from)->where('created_at', '<', $to);
        }
        if (isset($data['before'])) {
            $query->where('id', '<', $data['before']);
        }
        $rows = $query->get();

        return response()->json(['items' => $rows->take(40)->map->present()->values(), 'more' => $rows->count() > 40]);
    }

    public function summary(Request $request): JsonResponse
    {
        $date = $request->validate(['date' => ['sometimes', 'date_format:Y-m-d', 'before_or_equal:tomorrow']])['date'] ?? null;

        return response()->json(Monitor::summary($date));
    }

    /** What each person did between two local dates (default: the last 7 days, today included). */
    public function staff(Request $request): JsonResponse
    {
        $data = $request->validate(['from' => ['sometimes', 'date_format:Y-m-d'], 'to' => ['sometimes', 'date_format:Y-m-d', 'after_or_equal:from']]);
        [$from] = Monitor::day($data['from'] ?? now(Monitor::TZ)->subDays(6)->toDateString());
        [, $to] = Monitor::day($data['to'] ?? now(Monitor::TZ)->toDateString());

        $rows = Activity::query()->whereNotNull('user_id')->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->groupBy('user_id', 'type')->selectRaw('user_id, MAX(user_name) AS name, type, COUNT(*) AS n, COALESCE(SUM(amount),0) AS total, SUM(watch) AS flagged')->get();

        $people = [];
        foreach ($rows as $r) {
            $p = &$people[$r->user_id];
            $p ??= ['userId' => $r->user_id, 'name' => $r->name, 'sales' => 0, 'salesTotal' => 0, 'payments' => 0, 'paymentsTotal' => 0,
                'voids' => 0, 'withdrawals' => 0, 'priceChanges' => 0, 'logins' => 0, 'flagged' => 0];
            match ($r->type) {
                'SALE', 'INVOICE' => [$p['sales'] += $r->n, $p['salesTotal'] += $r->total],
                'PAYMENT' => [$p['payments'] += $r->n, $p['paymentsTotal'] += $r->total],
                'VOID' => $p['voids'] += $r->n,
                'WITHDRAWAL' => $p['withdrawals'] += $r->n,
                'PRICE' => $p['priceChanges'] += $r->n,
                'LOGIN' => $p['logins'] += $r->n,
                default => null,
            };
            $p['flagged'] += (int) $r->flagged;
            unset($p);
        }

        return response()->json(collect($people)->sortByDesc('salesTotal')->values());
    }

    public function settings(): JsonResponse
    {
        return response()->json(Monitor::settings()->present());
    }

    public function saveSettings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'discountPercent' => ['sometimes', 'integer', 'min:0', 'max:100'], 'bigAmount' => ['sometimes', 'integer', 'min:0', 'max:100000000000'],
            'opens' => ['sometimes', 'date_format:H:i'], 'closes' => ['sometimes', 'date_format:H:i'],
            'afterHours' => ['sometimes', 'boolean'], 'dailySummary' => ['sometimes', 'boolean'],
        ]);
        $map = ['discountPercent' => 'discount_percent', 'bigAmount' => 'big_amount', 'opens' => 'opens', 'closes' => 'closes', 'afterHours' => 'after_hours', 'dailySummary' => 'daily_summary'];
        $settings = Monitor::settings();
        $settings->update(collect($data)->mapWithKeys(fn ($v, $k) => [$map[$k] => $v])->all());

        return response()->json($settings->present());
    }
}
