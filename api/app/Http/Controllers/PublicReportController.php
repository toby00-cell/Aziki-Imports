<?php

namespace App\Http\Controllers;

use App\Models\AccountantLink;
use App\Support\Finance;
use App\Support\Plans;
use App\Support\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** The accountant's page: read-only, no sign-in, the link is the key. A dead link looks the same as one that never existed. */
class PublicReportController extends Controller
{
    private const HEADERS = ['Cache-Control' => 'no-store', 'Referrer-Policy' => 'no-referrer', 'X-Robots-Tag' => 'noindex, nofollow'];

    private const PRINT_JS = "document.getElementById('print').onclick=function(){window.print()}";

    private function find(string $token): AccountantLink
    {
        abort_unless(preg_match('/^[A-Za-z0-9]{40}$/D', $token), 404);
        $link = AccountantLink::withoutGlobalScope('business')->where('token_hash', AccountantLink::hash($token))->first();
        abort_unless($link && $link->active() && Plans::allows($link->business_id, 'report'), 404);

        return $link;
    }

    private function seen(AccountantLink $link): void
    {
        DB::table('accountant_links')->where('id', $link->id)->update(['views' => DB::raw('views + 1'), 'last_viewed_at' => now()]);
    }

    private function month(Request $request): string
    {
        $month = $request->query('month');
        if ($month === null || $month === '') {
            return now(Finance::TZ)->format('Y-m');
        }
        if (! is_string($month)) {
            return now(Finance::TZ)->format('Y-m');
        }
        abort_unless(Report::validMonth($month), 404);

        return $month;
    }

    public function show(Request $request, string $token): Response
    {
        $link = $this->find($token);
        $month = $this->month($request);
        $this->seen($link);
        $report = Report::build($link->business_id, $month);
        $current = now(Finance::TZ)->format('Y-m');
        $at = Carbon::parse($month.'-01', Finance::TZ);

        return response()->view('report.show', ['r' => $report, 'token' => $token, 'printing' => $link->label === AccountantLink::PRINT,
            'prev' => $at->copy()->subMonth()->format('Y-m'), 'next' => $month < $current ? $at->copy()->addMonth()->format('Y-m') : null, 'printJs' => self::PRINT_JS], 200, self::HEADERS + [
            'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-".base64_encode(hash('sha256', self::PRINT_JS, true))."'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"]);
    }

    public function csv(Request $request, string $token): Response
    {
        $link = $this->find($token);
        $month = $this->month($request);
        $this->seen($link);

        return response(Report::csv(Report::build($link->business_id, $month)), 200, self::HEADERS + [
            'Content-Type' => 'text/csv; charset=utf-8', 'Content-Disposition' => 'attachment; filename="report-'.$month.'.csv"']);
    }
}
