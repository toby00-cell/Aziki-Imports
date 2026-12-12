<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use App\Models\Expense;
use App\Support\CurrentBusiness;
use App\Support\Finance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MoneyController extends Controller
{
    private const MAX = 100_000_000_000_00; // 100 billion naira in kobo

    public function __construct(private CurrentBusiness $current) {}

    private function month(Request $request): string
    {
        return $request->validate(['month' => ['sometimes', 'date_format:Y-m']])['month'] ?? now(Finance::TZ)->format('Y-m');
    }

    // ---- Expenses -------------------------------------------------------------------------------------

    public function expenses(Request $request): JsonResponse
    {
        $month = $this->month($request);
        $from = Carbon::parse($month.'-01', Finance::TZ)->startOfMonth();
        $inMonth = fn () => Expense::where('spent_on', '>=', $from->toDateString())->where('spent_on', '<', $from->copy()->addMonth()->toDateString());
        $rows = $inMonth()->orderByDesc('spent_on')->orderByDesc('id')->limit(500)->get();

        return response()->json(['month' => $month, 'items' => $rows->map->present()->values(),
            'total' => (int) $inMonth()->sum('amount'), 'categories' => Finance::CATEGORIES]);
    }

    private function expenseRules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:1', 'max:'.self::MAX], 'category' => ['required', Rule::in(Finance::CATEGORIES)],
            'spentOn' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.Finance::today()->toDateString()], 'payee' => ['sometimes', 'nullable', 'string', 'max:120'],
            'note' => ['sometimes', 'nullable', 'string', 'max:300'],
        ];
    }

    public function addExpense(Request $request): JsonResponse
    {
        $d = $request->validate($this->expenseRules());
        $expense = Expense::create(['business_id' => $this->current->id(), 'amount' => $d['amount'], 'category' => $d['category'], 'spent_on' => $d['spentOn'],
            'payee' => $d['payee'] ?? null, 'note' => $d['note'] ?? null, 'recorded_by_id' => $request->user()->id]);

        return response()->json($expense->present(), 201);
    }

    public function updateExpense(Request $request, string $id): JsonResponse
    {
        $expense = Expense::findOrFail($id);
        if ($expense->bill_id) {
            throw ValidationException::withMessages(['expense' => 'This came from paying a bill. Change the bill instead.']);
        }
        $d = $request->validate($this->expenseRules());
        $expense->update(['amount' => $d['amount'], 'category' => $d['category'], 'spent_on' => $d['spentOn'], 'payee' => $d['payee'] ?? null, 'note' => $d['note'] ?? null]);

        return response()->json($expense->present());
    }

    public function deleteExpense(string $id): JsonResponse
    {
        $expense = Expense::findOrFail($id);
        if ($expense->bill_id) {
            throw ValidationException::withMessages(['expense' => 'This came from paying a bill. Change the bill instead.']);
        }
        $expense->delete();

        return response()->json(['ok' => true]);
    }

    // ---- Bills ----------------------------------------------------------------------------------------

    public function bills(): JsonResponse
    {
        $open = Bill::whereNull('paid_on')->orderBy('due_on')->orderBy('payee')->get();
        $paid = Bill::whereNotNull('paid_on')->orderByDesc('paid_on')->limit(20)->get();
        $today = Finance::today()->toDateString();

        return response()->json([
            'open' => $open->map(fn (Bill $b) => $b->present() + ['overdue' => $b->due_on->toDateString() < $today])->values(),
            'paid' => $paid->map->present()->values(), 'totalOpen' => (int) $open->sum('amount'),
        ]);
    }

    private function billRules(): array
    {
        return [
            'payee' => ['required', 'string', 'max:120'], 'description' => ['sometimes', 'nullable', 'string', 'max:200'],
            'kind' => ['required', Rule::in(['SUPPLIER', 'RENT', 'OTHER'])], 'amount' => ['required', 'integer', 'min:1', 'max:'.self::MAX],
            'dueOn' => ['required', 'date_format:Y-m-d', 'after_or_equal:2000-01-01', 'before_or_equal:2100-12-31'], 'repeat' => ['sometimes', 'nullable', Rule::in(['WEEKLY', 'MONTHLY', 'YEARLY'])],
        ];
    }

    public function addBill(Request $request): JsonResponse
    {
        $d = $request->validate($this->billRules());
        $bill = Bill::create(['business_id' => $this->current->id(), 'payee' => $d['payee'], 'description' => $d['description'] ?? null, 'kind' => $d['kind'],
            'amount' => $d['amount'], 'due_on' => $d['dueOn'], 'repeat' => $d['repeat'] ?? null, 'anchor_day' => (int) Carbon::parse($d['dueOn'])->day]);

        return response()->json($bill->present(), 201);
    }

    public function updateBill(Request $request, string $id): JsonResponse
    {
        $bill = Bill::whereNull('paid_on')->findOrFail($id);
        $d = $request->validate($this->billRules());
        $bill->update(['payee' => $d['payee'], 'description' => $d['description'] ?? null, 'kind' => $d['kind'], 'amount' => $d['amount'],
            'due_on' => $d['dueOn'], 'repeat' => $d['repeat'] ?? null, 'anchor_day' => (int) Carbon::parse($d['dueOn'])->day]);

        return response()->json($bill->present());
    }

    public function deleteBill(string $id): JsonResponse
    {
        Bill::findOrFail($id)->delete();

        return response()->json(['ok' => true]);
    }

    /** Pay a bill (in full, or part of a one-off bill). The payment is recorded as an expense. */
    public function payBill(Request $request, string $id): JsonResponse
    {
        $d = $request->validate(['amount' => ['sometimes', 'integer', 'min:1', 'max:'.self::MAX], 'paidOn' => ['sometimes', 'date_format:Y-m-d', 'before_or_equal:'.Finance::today()->toDateString()],
            'dueOn' => ['sometimes', 'date_format:Y-m-d']]);

        return DB::transaction(function () use ($id, $d, $request) {
            $bill = Bill::whereNull('paid_on')->lockForUpdate()->findOrFail($id);
            if (isset($d['dueOn']) && $d['dueOn'] !== $bill->due_on->toDateString()) {
                throw ValidationException::withMessages(['bill' => 'This bill has already been paid. Refresh to see its next date.']);
            }
            $amount = (int) ($d['amount'] ?? $bill->amount);
            if ($amount > $bill->amount) {
                throw ValidationException::withMessages(['amount' => 'That is more than the bill.']);
            }
            if ($bill->repeat && $amount !== $bill->amount) {
                throw ValidationException::withMessages(['amount' => 'A repeating bill is paid in full each time.']);
            }
            $on = $d['paidOn'] ?? Finance::today()->toDateString();
            $expense = Expense::create(['business_id' => $bill->business_id, 'amount' => $amount, 'spent_on' => $on, 'bill_id' => $bill->id,
                'category' => ['SUPPLIER' => 'STOCK', 'RENT' => 'RENT'][$bill->kind] ?? 'OTHER', 'payee' => $bill->payee, 'note' => $bill->description,
                'recorded_by_id' => $request->user()->id]);

            if ($bill->repeat) {
                $bill->due_on = Bill::next($bill->repeat, Carbon::parse($bill->due_on), $bill->anchor_day)->toDateString();
            } elseif ($amount === $bill->amount) {
                $bill->paid_on = $on;
            } else {
                $bill->amount -= $amount;
            }
            $bill->save();

            return response()->json(['bill' => $bill->present(), 'expense' => $expense->present()]);
        });
    }

    // ---- The month, cash and the forecast --------------------------------------------------------------

    public function summary(Request $request): JsonResponse
    {
        return response()->json(Finance::summary($this->current->id(), $this->month($request)));
    }

    public function settings(): JsonResponse
    {
        return response()->json(Finance::settings()->present());
    }

    public function saveSettings(Request $request): JsonResponse
    {
        $d = $request->validate(['cashOnHand' => ['sometimes', 'integer', 'min:0', 'max:'.self::MAX], 'minCash' => ['sometimes', 'integer', 'min:0', 'max:'.self::MAX]]);
        $s = Finance::settings();
        if (isset($d['cashOnHand'])) {
            $s->cash_on_hand = $d['cashOnHand'];
            $s->cash_as_of = Finance::today()->toDateString();
            $s->warned_at = null;
        }
        if (isset($d['minCash'])) {
            $s->min_cash = $d['minCash'];
        }
        $s->save();

        return response()->json($s->present());
    }

    public function forecast(): JsonResponse
    {
        return response()->json(Finance::forecast($this->current->id()));
    }
}
