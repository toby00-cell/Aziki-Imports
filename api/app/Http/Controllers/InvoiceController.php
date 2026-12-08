<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\InvoicePayment;
use App\Support\CurrentBusiness;
use App\Support\Invoices;
use App\Support\Monitor;
use App\Support\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

/** The seller's invoices: write them, send them, record what they were paid. */
class InvoiceController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function one(string $id, int $status = 200): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        $items = InvoiceItem::where('invoice_id', $id)->orderBy('id')->get();
        $payments = InvoicePayment::where('invoice_id', $id)->where('status', '!=', 'PENDING')->orderBy('id')->get();

        return response()->json($invoice->present($items, $payments), $status);
    }

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['state' => ['sometimes', Rule::in(['DRAFT', 'UNPAID', 'PART_PAID', 'OVERDUE', 'PAID', 'VOID'])],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'], 'customerId' => ['sometimes', 'string', 'max:32']]);
        $today = now()->toDateString();
        $q = trim((string) ($data['q'] ?? ''));

        $invoices = Invoice::query()
            ->when($data['customerId'] ?? null, fn ($w, $id) => $w->where('customer_id', $id))
            ->when($q !== '', fn ($w) => $w->where(fn ($x) => $x->where('number', 'like', '%'.addcslashes($q, '%_\\').'%')
                ->orWhere('customer_name', 'like', '%'.addcslashes($q, '%_\\').'%')))
            ->when($data['state'] ?? null, fn ($w, $state) => match ($state) {
                'DRAFT' => $w->where('status', 'DRAFT'),
                'VOID' => $w->where('status', 'VOID'),
                'PAID' => $w->where('status', 'SENT')->whereColumn('paid_total', '>=', 'total'),
                'OVERDUE' => $w->where('status', 'SENT')->whereColumn('paid_total', '<', 'total')->where('due_date', '<', $today),
                'PART_PAID' => $w->where('status', 'SENT')->whereColumn('paid_total', '<', 'total')->where('paid_total', '>', 0)
                    ->where(fn ($x) => $x->whereNull('due_date')->orWhere('due_date', '>=', $today)),
                'UNPAID' => $w->where('status', 'SENT')->where('paid_total', 0)->where(fn ($x) => $x->whereNull('due_date')->orWhere('due_date', '>=', $today)),
            })
            ->orderByDesc('created_at')->orderByDesc('id')->limit(200)->get();

        $open = Invoice::where('status', 'SENT')->whereColumn('paid_total', '<', 'total');
        $summary = [
            'owed' => (int) (clone $open)->sum(DB::raw('total - paid_total')),
            'overdue' => (int) (clone $open)->where('due_date', '<', $today)->sum(DB::raw('total - paid_total')),
            'overdueCount' => (clone $open)->where('due_date', '<', $today)->count(),
            'paidThisMonth' => (int) InvoicePayment::where('status', 'PAID')->where('paid_on', '>=', now()->startOfMonth()->toDateString())->sum('amount'),
            'drafts' => Invoice::where('status', 'DRAFT')->count(),
        ];

        return response()->json(['summary' => $summary, 'invoices' => $invoices->map(fn (Invoice $i) => $i->present())->values()]);
    }

    public function show(string $id): JsonResponse
    {
        return $this->one($id);
    }

    private function rules(): array
    {
        return [
            'customerId' => ['sometimes', 'nullable', 'string', 'max:32'],
            'customerName' => ['sometimes', 'nullable', 'string', 'max:160'], 'customerPhone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'customerEmail' => ['sometimes', 'nullable', 'email:rfc', 'max:255'], 'customerAddress' => ['sometimes', 'nullable', 'string', 'max:400'],
            'dueDate' => ['sometimes', 'nullable', 'date_format:Y-m-d'], 'note' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'discount' => ['sometimes', 'integer:strict', 'min:0', 'max:10000000000000'], 'vat' => ['sometimes', 'boolean'],
            'stockOut' => ['sometimes', 'boolean'], 'warehouseId' => ['sometimes', 'nullable', 'string', 'max:32'],
            'lines' => ['required', 'array', 'min:1', 'max:100'],
            'lines.*.productId' => ['sometimes', 'nullable', 'string', 'max:32'],
            'lines.*.description' => ['sometimes', 'nullable', 'string', 'max:300'],
            'lines.*.quantity' => ['required', 'integer:strict', 'min:1', 'max:1000000'],
            'lines.*.unitPrice' => ['required', 'integer:strict', 'min:0', 'max:10000000000'],
        ];
    }

    /**
     * Saves an invoice. With send, it is sent at once. With payment as well, it is a counter sale:
     * sent, stock taken, and paid in one go, or none of it.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules() + [
            'send' => ['sometimes', 'boolean'],
            'payment' => ['sometimes', 'array', 'min:1'], 'payment.method' => ['required_with:payment', Rule::in(['CASH', 'TRANSFER', 'POS', 'OTHER'])],
        ]);
        abort_if(isset($data['payment']) && ! ($data['send'] ?? false), 422, 'A payment needs the invoice to be sent.');
        $user = $request->user()->id;

        $id = DB::transaction(function () use ($data, $user) {
            $invoice = Invoices::saveDraft(null, $data, $user);
            if ($data['send'] ?? false) {
                $invoice = Invoices::send($invoice->id, $user);
                if (isset($data['payment'])) {
                    Invoices::addPayment($invoice->id, $invoice->total, $data['payment']['method'], null, null, $user);
                }
            }

            return $invoice->id;
        });
        if ($data['send'] ?? false) {
            Monitor::sent(Invoice::findOrFail($id), $request->user(), isset($data['payment']));
        }

        return $this->one($id, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        if ($invoice->status !== 'DRAFT') {
            $changes = $request->validate(['dueDate' => ['sometimes', 'nullable', 'date_format:Y-m-d'], 'note' => ['sometimes', 'nullable', 'string', 'max:1000']]);
            $columns = [];
            foreach (['dueDate' => 'due_date', 'note' => 'note'] as $field => $column) {
                if (array_key_exists($field, $changes)) {
                    $columns[$column] = $changes[$field];
                }
            }
            Invoices::adjust($id, $columns);

            return $this->one($id);
        }
        Invoices::saveDraft($id, $request->validate($this->rules()), $request->user()->id);

        return $this->one($id);
    }

    public function destroy(string $id): JsonResponse
    {
        Invoice::findOrFail($id);
        Invoices::destroyDraft($id);

        return response()->json(['ok' => true]);
    }

    public function send(Request $request, string $id): JsonResponse
    {
        Invoices::send($id, $request->user()->id);
        Monitor::sent(Invoice::findOrFail($id), $request->user(), false);

        return $this->one($id);
    }

    public function void(Request $request, string $id): JsonResponse
    {
        $reason = $request->validate(['reason' => ['required', 'string', 'max:300']])['reason'];
        Invoices::void($id, $reason, $request->user()->id);
        Monitor::voided(Invoice::findOrFail($id), $reason, $request->user());

        return $this->one($id);
    }

    public function pay(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['amount' => ['required', 'integer:strict', 'min:1', 'max:10000000000000'],
            'method' => ['required', Rule::in(['CASH', 'TRANSFER', 'POS', 'OTHER'])], 'paidOn' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'note' => ['sometimes', 'nullable', 'string', 'max:300']]);
        $invoice = Invoice::findOrFail($id);
        Invoices::addPayment($id, $data['amount'], $data['method'], $data['paidOn'] ?? null, $data['note'] ?? null, $request->user()->id);
        Monitor::paid($invoice, $data['amount'], $data['method'], $request->user());

        return $this->one($id);
    }

    public function unpay(Request $request, string $id, string $paymentId): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        $amount = (int) InvoicePayment::where('invoice_id', $id)->whereKey($paymentId)->value('amount');
        Invoices::removePayment($id, $paymentId);
        Monitor::unpaid($invoice, $amount, $request->user());

        return $this->one($id);
    }

    /** Sends the customer their link by email. */
    public function email(string $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        abort_unless($invoice->status === 'SENT', 409, 'Send the invoice first.');
        abort_unless($invoice->customer_email, 422, 'This customer has no email address.');
        $business = Invoices::settings()->business_name ?: \App\Models\Business::findOrFail($invoice->business_id)->name;
        Mail::raw("Hello {$invoice->customer_name},\n\n{$business} sent you invoice {$invoice->number} for ".Money::format($invoice->total).
            ".\nView it and pay here:\n".route('invoice.show', $invoice->token), function ($m) use ($invoice, $business) {
                $m->to($invoice->customer_email)->subject("Invoice {$invoice->number} from {$business}");
            });

        return response()->json(['ok' => true]);
    }
}
