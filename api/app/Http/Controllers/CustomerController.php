<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** People and businesses the seller invoices. */
class CustomerController extends Controller
{
    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'], 'company' => ['sometimes', 'nullable', 'string', 'max:160'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'], 'email' => ['sometimes', 'nullable', 'email:rfc', 'max:255'],
            'address' => ['sometimes', 'nullable', 'string', 'max:400'],
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $customers = Customer::when($q !== '', fn ($query) => $query->where(fn ($w) => $w->where('name', 'like', '%'.addcslashes($q, '%_\\').'%')
            ->orWhere('company', 'like', '%'.addcslashes($q, '%_\\').'%')->orWhere('phone', 'like', '%'.addcslashes($q, '%_\\').'%')))
            ->orderBy('name')->limit(300)->get();
        // What each one still owes on sent invoices.
        $owes = Invoice::where('status', 'SENT')->whereColumn('paid_total', '<', 'total')->whereNotNull('customer_id')->whereIn('customer_id', $customers->pluck('id'))
            ->groupBy('customer_id')->selectRaw('customer_id, SUM(total - paid_total) AS owed')->pluck('owed', 'customer_id')
            ->map(fn ($n) => max(0, (int) $n))->all();

        return response()->json($customers->map(fn (Customer $c) => $c->present($owes))->values());
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(Customer::create($request->validate($this->rules()))->present(), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $customer = Customer::findOrFail($id);
        $customer->update($request->validate($this->rules()));

        return response()->json($customer->present());
    }

    /** Invoices already sent keep the name and details they were sent with. */
    public function destroy(string $id): JsonResponse
    {
        $customer = Customer::findOrFail($id);
        DB::transaction(function () use ($customer) {
            Invoice::where('customer_id', $customer->id)->update(['customer_id' => null]);
            $customer->delete();
        });

        return response()->json(['ok' => true]);
    }
}
