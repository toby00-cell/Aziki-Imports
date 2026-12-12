<?php

namespace App\Http\Controllers;

use App\Models\AccountantLink;
use App\Support\CurrentBusiness;
use App\Support\Finance;
use App\Support\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

/** The owner's side of the monthly report and of the links an accountant reads it through. */
class ReportController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function month(Request $request): string
    {
        $month = $request->input('month') ?? now(Finance::TZ)->format('Y-m');
        abort_unless(is_string($month) && Report::validMonth($month), 422, 'Choose a month that is not in the future.');

        return $month;
    }

    public function show(Request $request): JsonResponse
    {
        return response()->json(Report::build($this->current->id(), $this->month($request)));
    }

    public function csv(Request $request): Response
    {
        $month = $this->month($request);
        $name = 'report-'.$month.'.csv';

        return response(Report::csv(Report::build($this->current->id(), $month)), 200, [
            'Content-Type' => 'text/csv; charset=utf-8', 'Content-Disposition' => 'attachment; filename="'.$name.'"', 'Cache-Control' => 'no-store']);
    }

    /** A short-lived link to the printable page, so the owner can print or save it as a PDF. */
    public function open(Request $request): JsonResponse
    {
        $month = $this->month($request);
        [$link, $token] = $this->make(AccountantLink::PRINT, now()->addMinutes(15), $request);

        return response()->json(['url' => route('accountant.show', ['token' => $token, 'month' => $month]), 'expiresAt' => $link->expires_at->toIso8601String()]);
    }

    public function links(): JsonResponse
    {
        $this->current->id();
        $rows = AccountantLink::where('label', '!=', AccountantLink::PRINT)->orderByDesc('created_at')->orderByDesc('id')->limit(50)->get();

        return response()->json(['items' => $rows->map->present()->values()]);
    }

    public function addLink(Request $request): JsonResponse
    {
        $request->merge(['label' => is_string($request->input('label')) ? trim($request->input('label')) : $request->input('label')]);
        $d = $request->validate(['label' => ['required', 'string', 'min:1', 'max:80', Rule::notIn([AccountantLink::PRINT])], 'days' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:365']]);
        $live = AccountantLink::where('label', '!=', AccountantLink::PRINT)->whereNull('revoked_at')->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))->count();
        abort_if($live >= 10, 422, 'You already have 10 active accountant links. Remove one first.');

        [$link, $token] = $this->make($d['label'], isset($d['days']) ? now()->addDays((int) $d['days']) : null, $request);

        // The only time the full link is shown: only a fingerprint of it is kept.
        return response()->json($link->present() + ['url' => route('accountant.show', ['token' => $token])], 201);
    }

    public function revoke(string $id): JsonResponse
    {
        $link = AccountantLink::findOrFail($id);
        if ($link->revoked_at === null) {
            $link->update(['revoked_at' => now()]);
        }

        return response()->json($link->fresh()->present());
    }

    /** @return array{0: AccountantLink, 1: string} */
    private function make(string $label, $expires, Request $request): array
    {
        // Short-lived print links are only needed for minutes: clear the old ones as new ones are made.
        AccountantLink::where('label', AccountantLink::PRINT)->where('expires_at', '<', now()->subDay())->delete();
        $token = Str::random(40);
        $link = AccountantLink::create(['business_id' => $this->current->id(), 'label' => $label, 'token_hash' => AccountantLink::hash($token),
            'expires_at' => $expires, 'created_by_id' => $request->user()->id]);

        return [$link, $token];
    }
}
