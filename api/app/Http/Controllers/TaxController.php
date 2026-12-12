<?php

namespace App\Http\Controllers;

use App\Models\TaxProfile;
use App\Support\CurrentBusiness;
use App\Support\Tax;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** The tax-readiness checklist: what to have in place and the dates to keep. The owner's page only. */
class TaxController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    public function show(): JsonResponse
    {
        return response()->json(Tax::report($this->current->id()));
    }

    public function saveProfile(Request $request): JsonResponse
    {
        $d = $request->validate([
            'structure' => ['required', Rule::in(['SOLE', 'COMPANY'])], 'vatRegistered' => ['required', 'boolean'], 'paysStaff' => ['required', 'boolean'],
            'withholds' => ['required', 'boolean'], 'yearEndMonth' => ['sometimes', 'integer', 'between:1,12'],
        ]);
        $id = $this->current->id();
        DB::transaction(function () use ($id, $d) {
            // Make sure the row exists, then lock it, so two taps at once cannot collide or lose each other.
            TaxProfile::withoutGlobalScope('business')->insertOrIgnore(['business_id' => $id, 'structure' => $d['structure'], 'checks' => '[]', 'reminded' => '[]', 'created_at' => now(), 'updated_at' => now()]);
            $p = TaxProfile::withoutGlobalScope('business')->where('business_id', $id)->lockForUpdate()->firstOrFail();
            $p->fill(['structure' => $d['structure'], 'vat_registered' => $d['vatRegistered'], 'pays_staff' => $d['paysStaff'], 'withholds' => $d['withholds'],
                'year_end_month' => $d['yearEndMonth'] ?? $p->year_end_month ?? 12]);
            $this->prune($p);   // saves
        });

        return response()->json(Tax::report($id));
    }

    /** Mark a checklist item or a date as done, or take that back. */
    public function check(Request $request): JsonResponse
    {
        $d = $request->validate(['key' => ['required', 'string', 'max:40'], 'done' => ['required', 'boolean']]);
        $id = $this->current->id();
        abort_unless(TaxProfile::find($id), 422, 'Answer the questions about your business first.');

        DB::transaction(function () use ($id, $d) {
            $p = TaxProfile::withoutGlobalScope('business')->where('business_id', $id)->lockForUpdate()->firstOrFail();
            $this->tick($p, $d['key'], $d['done']);
        });

        return response()->json(Tax::report($id));
    }

    private function tick(TaxProfile $p, string $key, bool $done): void
    {
        $manual = array_keys(array_filter(Tax::ITEMS, fn ($i) => ! $i['auto']));
        if ($p->pays_staff) {
            $manual[] = 'staff';
        }
        $dates = array_column(Tax::deadlines($p), 'key');
        abort_unless(in_array($key, $manual, true) || in_array($key, $dates, true), 422, 'That item is not on your list.');

        $checks = $p->checks ?? [];
        if ($done) {
            $checks[$key] = Tax::today()->toDateString();
        } else {
            unset($checks[$key]);
        }
        $p->checks = $checks;
        $p->save();
    }

    /** Drop ticks for dates that no longer apply or have long passed, so the record stays small. */
    private function prune(TaxProfile $p): void
    {
        $keep = array_merge(array_keys(Tax::ITEMS), $p->pays_staff ? ['staff'] : [], array_column(Tax::deadlines($p), 'key'));
        $p->checks = array_intersect_key($p->checks ?? [], array_flip($keep));
        $p->save();
    }
}
