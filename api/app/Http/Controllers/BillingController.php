<?php

namespace App\Http\Controllers;

use App\Models\BillingPayment;
use App\Models\Subscription;
use App\Support\Billing;
use App\Support\CurrentBusiness;
use App\Support\Paystack;
use App\Support\PaystackFailure;
use App\Support\Plans;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** The owner's plan page: what they're on, what they use, and paying for more. */
class BillingController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function summary(): array
    {
        $id = $this->current->id();
        $plan = Plans::of($id);
        $sub = Subscription::where('business_id', $id)->first();

        $usage = collect(['warehouses' => 'Locations', 'users' => 'People', 'products' => 'Products'])->map(fn ($label, $key) => [
            'key' => $key, 'label' => $label, 'used' => Plans::used($id, $key), 'limit' => $plan['rules']['limits'][$key],
        ])->values();

        return [
            'plan' => $plan['plan'], 'planName' => $plan['name'], 'status' => $plan['status'],
            'endsAt' => $plan['endsAt']?->toIso8601String(), 'interval' => $sub?->interval,
            'autoRenew' => (bool) ($sub?->auto_renew && $sub?->authorization_code),
            'card' => $sub?->authorization_code ? ['last4' => $sub->card_last4, 'brand' => $sub->card_brand] : null,
            'canPay' => Paystack::configured(),
            'usage' => $usage,
            'features' => ['templates' => $plan['rules']['templates'] === null ? 'all' : 'free', 'badge' => $plan['rules']['badge'],
                'requests' => $plan['rules']['requests'], 'advanced' => $plan['rules']['advanced'], 'invoices' => $plan['rules']['invoices']],
            'plans' => collect(config('plans.plans'))->map(fn ($p, $key) => [
                'id' => $key, 'name' => $p['name'], 'limits' => $p['limits'], 'allTemplates' => $p['templates'] === null,
                'badge' => $p['badge'], 'requests' => $p['requests'], 'advanced' => $p['advanced'], 'invoices' => $p['invoices'],
                'monthly' => $p['price']['MONTHLY'] ?? 0, 'yearly' => $p['price']['YEARLY'] ?? 0,
            ])->values(),
            'payments' => BillingPayment::where('business_id', $id)->where('status', 'PAID')->orderByDesc('paid_at')->orderByDesc('id')->limit(12)->get()
                ->map(fn ($p) => ['reference' => $p->reference, 'plan' => $p->plan, 'interval' => $p->interval, 'amount' => $p->amount,
                    'paidAt' => $p->paid_at->toIso8601String()])->values(),
        ];
    }

    public function show(): JsonResponse
    {
        return response()->json($this->summary());
    }

    /** Where to send the owner to pay. */
    public function checkout(Request $request): JsonResponse
    {
        $data = $request->validate([
            'plan' => ['required', Rule::in(['STARTER', 'BUSINESS'])],
            'interval' => ['required', Rule::in(['MONTHLY', 'YEARLY'])],
        ]);

        try {
            $url = Billing::start($this->current->id(), $request->user()->email, $data['plan'], $data['interval']);
        } catch (PaystackFailure $e) {
            abort(502, $e->getMessage());
        }

        return response()->json(['url' => $url]);
    }

    /** The owner came back from Paystack. We ask Paystack, not the browser. */
    public function confirm(Request $request): JsonResponse
    {
        $data = $request->validate(['reference' => ['required', 'string', 'max:60']]);
        $payment = BillingPayment::where('business_id', $this->current->id())->where('reference', $data['reference'])->firstOrFail();

        try {
            $payment = Billing::confirm($payment->reference);
        } catch (PaystackFailure $e) {
            abort(502, $e->getMessage());
        }

        return response()->json($this->summary() + ['paid' => $payment->status === 'PAID']);
    }

    public function autoRenew(Request $request): JsonResponse
    {
        $data = $request->validate(['enabled' => ['required', 'boolean']]);
        $sub = Subscription::where('business_id', $this->current->id())->firstOrFail();
        abort_if($data['enabled'] && ! $sub->authorization_code, 422, 'Pay once with a card to turn on automatic renewal.');
        $sub->update(['auto_renew' => $data['enabled']]);

        return response()->json($this->summary());
    }
}
