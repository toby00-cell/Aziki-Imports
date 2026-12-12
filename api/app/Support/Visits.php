<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

/** Counting visits to the public store, without cookies, scripts or stored IP addresses. */
class Visits
{
    public const TZ = 'Africa/Lagos';

    public const KEEP_DAYS = 90;

    private const BOT = '/bot[\/;)]|bot$|\bbot\b|crawl|spider|slurp|monitor|headless|curl|wget|python|java\/|go-http|okhttp|axios|scrapy|lighthouse|facebookexternalhit|whatsapp|telegram|discord|skype|embedly|validator/i';

    public static function today(): string
    {
        return now(self::TZ)->toDateString();
    }

    public static function isBot(?string $agent): bool
    {
        return $agent === null || trim($agent) === '' || preg_match(self::BOT, $agent) === 1;
    }

    /** Where the visitor came from: a ?utm_source=, otherwise the referring site, otherwise Direct. */
    public static function source(Request $request): string
    {
        $utm = $request->query('utm_source');
        if (is_string($utm) && trim($utm) !== '') {
            return self::name(preg_replace('/[^\p{L}\p{N} ._-]/u', '', $utm) ?: 'Direct');
        }
        $host = parse_url((string) $request->headers->get('referer'), PHP_URL_HOST);
        if (! is_string($host) || $host === '') {
            return 'Direct';
        }
        $host = Str::lower(preg_replace('/^www\./', '', $host));
        if ($host === Str::lower((string) $request->getHost())) {
            return 'Direct';
        }

        return self::name($host);
    }

    private static function name(string $raw): string
    {
        $raw = trim($raw);
        $known = ['google' => 'Google', 'facebook' => 'Facebook', 'instagram' => 'Instagram', 'whatsapp' => 'WhatsApp', 'twitter' => 'X', 'x' => 'X',
            'tiktok' => 'TikTok', 'bing' => 'Bing', 'youtube' => 'YouTube'];
        $hosts = ['google.com' => 'Google', 'facebook.com' => 'Facebook', 'fb.com' => 'Facebook', 'fb.me' => 'Facebook', 'instagram.com' => 'Instagram',
            'whatsapp.com' => 'WhatsApp', 'wa.me' => 'WhatsApp', 'twitter.com' => 'X', 't.co' => 'X', 'x.com' => 'X', 'tiktok.com' => 'TikTok',
            'bing.com' => 'Bing', 'youtube.com' => 'YouTube', 'youtu.be' => 'YouTube'];
        $lower = Str::lower($raw);
        if (isset($known[$lower])) {
            return $known[$lower];
        }
        foreach ($hosts as $domain => $label) {
            if ($lower === $domain || str_ends_with($lower, '.'.$domain)) {
                return $label;
            }
        }
        if (preg_match('/^google\.[a-z.]{2,6}$/', $lower)) {
            return 'Google';
        }

        return mb_substr($raw, 0, 60) ?: 'Direct';
    }

    /** Where the request came from, read from the headers Cloudflare adds. Nothing is looked up from the IP. */
    public static function place(Request $request): array
    {
        if (! config('visits.behind_cloudflare')) {
            return ['country' => null, 'region' => null, 'city' => null, 'lat' => null, 'lng' => null];
        }
        $country = strtoupper((string) $request->header('cf-ipcountry'));
        $country = preg_match('/^[A-Z]{2}$/', $country) === 1 && ! in_array($country, ['XX', 'T1'], true) ? $country : null;
        $lat = $request->header('cf-iplatitude');
        $lng = $request->header('cf-iplongitude');
        $ok = $country !== null && is_numeric($lat) && is_numeric($lng) && abs((float) $lat) <= 90 && abs((float) $lng) <= 180;

        return [
            'country' => $country,
            'region' => $country ? self::clean($request->header('cf-region')) : null,
            'city' => $country ? self::clean($request->header('cf-ipcity')) : null,
            'lat' => $ok ? round((float) $lat, 1) : null,
            'lng' => $ok ? round((float) $lng, 1) : null,
        ];
    }

    private static function clean(?string $value): ?string
    {
        $value = trim(preg_replace('/[\x00-\x1F\x7F]/u', '', (string) $value));

        return $value === '' ? null : mb_substr($value, 0, 80);
    }

    /** Count one page view. Never throws: a failure here must not touch the shopper's page. */
    public static function record(string $businessId, Request $request): void
    {
        try {
            $ip = (string) (config('visits.behind_cloudflare') && $request->header('cf-connecting-ip') ? $request->header('cf-connecting-ip') : $request->ip());
            // Blunts someone who invents visitors to fill the table.
            if (! RateLimiter::attempt('visit:'.hash('sha256', $businessId.'|'.$ip), 2000, fn () => true, 86400)) {
                return;
            }
            $day = self::today();
            $visitor = substr(hash('sha256', implode('|', [$businessId, $day, $ip, (string) $request->userAgent(), config('app.key')])), 0, 32);
            $row = ['business_id' => $businessId, 'day' => $day, 'visitor' => $visitor];

            $new = DB::table('store_visits')->insertOrIgnore($row + self::place($request) + [
                'device' => preg_match('/mobile|android|iphone|ipad/i', (string) $request->userAgent()) ? 'MOBILE' : 'DESKTOP',
                'source' => self::source($request), 'views' => 1,
            ]);
            if ($new === 0) {
                DB::table('store_visits')->where($row)->where('views', '<', 1000)->increment('views');
            }
        } catch (\Throwable $e) {
            report($e);
        }
    }

    public static function prune(): int
    {
        return DB::table('store_visits')->where('day', '<', now(self::TZ)->subDays(self::KEEP_DAYS)->toDateString())->delete();
    }

    /** @return array<string, mixed> */
    public static function report(string $businessId, int $days): array
    {
        $from = now(self::TZ)->subDays($days - 1)->toDateString();
        $rows = fn () => DB::table('store_visits')->where('business_id', $businessId)->where('day', '>=', $from);

        $daily = $rows()->groupBy('day')->selectRaw('day, count(*) as visitors, sum(views) as views')->get()->keyBy(fn ($r) => (string) $r->day);
        $series = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $d = now(self::TZ)->subDays($i)->toDateString();
            $series[] = ['day' => $d, 'visitors' => (int) ($daily[$d]->visitors ?? 0), 'views' => (int) ($daily[$d]->views ?? 0)];
        }

        $count = fn (string $column, int $limit) => $rows()->selectRaw("{$column} as name, count(*) as visitors")->groupBy($column)
            ->orderByDesc('visitors')->orderBy('name')->limit($limit)->get()->map(fn ($r) => ['name' => $r->name, 'visitors' => (int) $r->visitors])->values();

        return [
            'days' => $days,
            'visitors' => (int) $rows()->count(),
            'views' => (int) $rows()->sum('views'),
            'daily' => $series,
            'places' => $rows()->whereNotNull('lat')->selectRaw('country, region, city, lat, lng, count(*) as visitors')
                ->groupBy('country', 'region', 'city', 'lat', 'lng')->orderByDesc('visitors')->limit(80)->get()
                ->map(fn ($r) => ['country' => $r->country, 'region' => $r->region, 'city' => $r->city, 'lat' => (float) $r->lat, 'lng' => (float) $r->lng, 'visitors' => (int) $r->visitors])->values(),
            'countries' => $rows()->whereNotNull('country')->selectRaw('country as code, count(*) as visitors')->groupBy('country')
                ->orderByDesc('visitors')->orderBy('code')->limit(60)->get()->map(fn ($r) => ['code' => $r->code, 'visitors' => (int) $r->visitors])->values(),
            'sources' => $count('source', 10),
            'devices' => $count('device', 2),
            'unknownPlace' => (int) $rows()->whereNull('country')->count(),
        ];
    }
}
