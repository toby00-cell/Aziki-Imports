<?php

namespace App\Http\Controllers;

use App\Support\Billing;
use App\Support\Invoices;
use App\Support\Payments;
use App\Support\Paystack;
use App\Support\PaystackFailure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Paystack telling us about a payment. Signed with our secret key. */
class PaystackWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        abort_unless(Paystack::configured() && hash_equals(
            hash_hmac('sha512', $request->getContent(), Paystack::secret()),
            (string) $request->header('x-paystack-signature'),
        ), 401, 'Bad signature');

        $reference = $request->input('data.reference');
        if ($request->input('event') === 'charge.success' && is_string($reference)) {
            try {
                // SB- is a plan payment to StockWise, SW- an order. Either way Paystack is asked before anything is believed.
                if (str_starts_with($reference, 'SB-')) {
                    $key = 'charge.success:'.($request->input('data.id') ?? $reference);
                    if (! DB::table('billing_events')->where('event_key', $key)->exists()) {
                        // Only a payment that really went through is recorded as done; anything else may be sent again.
                        if (Billing::confirm($reference)?->status === 'PAID') {
                            DB::table('billing_events')->insertOrIgnore(['id' => (string) Str::ulid(), 'event_key' => $key,
                                'type' => 'charge.success', 'processed_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
                        }
                    }
                } elseif (str_starts_with($reference, 'SI-')) {
                    Invoices::confirmOnline($reference); // a customer paying an invoice
                } else {
                    Payments::confirm($reference);
                }
            } catch (PaystackFailure $e) {
                report($e);
                abort(503, 'Try again later'); // Paystack sends it again
            }
        }

        return response()->json(['ok' => true]);
    }
}
