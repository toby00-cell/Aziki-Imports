<?php

namespace App\Http\Controllers;

use App\Models\DeliveryArea;
use App\Models\Notification;
use App\Models\StoreSite;
use App\Support\Paystack;
use App\Support\PaystackFailure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/** Delivery areas, pay on delivery, and the bank account sales are paid into. */
class CheckoutSettingsController extends Controller
{
    private function site(): StoreSite
    {
        return StoreSite::first() ?? abort(409, 'Save your store settings first');
    }

    public function delivery(Request $request): JsonResponse
    {
        $data = $request->validate([
            'pickupEnabled' => ['required', 'boolean'],
            'payOnDelivery' => ['required', 'boolean'],
            'areas' => ['present', 'array', 'list', 'max:60'],
            'areas.*' => ['required', 'array'],
            'areas.*.name' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
            'areas.*.fee' => ['required', 'integer:strict', 'min:0', 'max:100000000'],
        ]);
        abort_if(! $data['pickupEnabled'] && empty($data['areas']), 422, 'Offer pick-up or at least one delivery area');
        $id = $this->site()->id;

        DB::transaction(function () use ($data, $id) {
            $site = StoreSite::whereKey($id)->lockForUpdate()->firstOrFail();
            $site->update(['pickup_enabled' => $data['pickupEnabled'], 'pay_on_delivery' => $data['payOnDelivery']]);
            DeliveryArea::query()->delete();
            foreach ($data['areas'] ?? [] as $position => $area) {
                DeliveryArea::create(['name' => $area['name'], 'fee' => $area['fee'], 'position' => $position]);
            }
        });

        return response()->json($this->site()->present());
    }

    private function paystack(\Closure $work): mixed
    {
        try {
            return $work(app(Paystack::class));
        } catch (PaystackFailure $e) {
            abort(502, $e->getMessage());
        }
    }

    private function account(Request $request, array $extra = []): array
    {
        return $request->validate($extra + [
            'bankCode' => ['required', 'string', 'regex:/^[A-Za-z0-9]{2,10}$/D'],
            'accountNumber' => ['required', 'string', 'regex:/^\d{10}$/D'],
        ], ['accountNumber.regex' => 'Enter the 10-digit account number.']);
    }

    public function banks(): JsonResponse
    {
        return response()->json($this->paystack(fn (Paystack $p) => $p->banks()));
    }

    /** Shows whose account it is, so the owner can check before saving. */
    public function resolve(Request $request): JsonResponse
    {
        $data = $this->account($request);

        return response()->json(['accountName' => $this->paystack(fn (Paystack $p) => $p->accountName($data['bankCode'], $data['accountNumber']))]);
    }

    /** Owner only, and the password again: this decides where the money goes. */
    public function payout(Request $request): JsonResponse
    {
        $data = $this->account($request, ['password' => ['required', 'string', 'max:200']]);
        abort_unless(Hash::check($data['password'], $request->user()->password), 422, 'That password is not correct');
        $site = $this->site();

        $saved = $this->paystack(function (Paystack $p) use ($site, $data) {
            $bank = collect($p->banks())->firstWhere('code', $data['bankCode']);
            abort_unless($bank, 422, 'Choose a bank from the list');
            $name = $p->accountName($data['bankCode'], $data['accountNumber']);
            $code = $p->saveSubaccount($site->paystack_subaccount, $site->name, $data['bankCode'], $data['accountNumber']);

            return ['paystack_subaccount' => $code, 'payout_bank_code' => $data['bankCode'], 'payout_bank_name' => $bank['name'],
                'payout_account_name' => $name, 'payout_last4' => substr($data['accountNumber'], -4)];
        });
        $site->update($saved);
        Notification::create(['type' => 'ORDER', 'message' => "Sales are now paid to {$saved['payout_bank_name']}, account ending {$saved['payout_last4']} ({$saved['payout_account_name']}). Changed by {$request->user()->name}."]);

        return response()->json($site->present());
    }
}
