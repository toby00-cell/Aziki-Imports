<?php

namespace App\Http\Controllers;

use App\Models\Business;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\InvoiceSettings;
use App\Support\CurrentBusiness;
use App\Support\Invoices;
use App\Support\Paystack;
use App\Support\PaystackFailure;
use App\Support\Photos;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** The customer's invoice page: no sign-in, no sessions. The link is the key. */
class PublicInvoiceController extends Controller
{
    private const PRINT_JS = "document.getElementById('print').onclick=function(){window.print()}";

    private function find(string $token): Invoice
    {
        abort_unless(preg_match('/^[A-Za-z0-9]{40}$/D', $token), 404);

        return Invoices::forToken($token);
    }

    private function sameOrigin(Request $request): void
    {
        $origin = $request->headers->get('Origin');
        if ($origin === null) {
            return;
        }
        $parts = parse_url($origin);
        $host = ($parts['host'] ?? '').(isset($parts['port']) ? ':'.$parts['port'] : '');
        abort_unless(strcasecmp($host, $request->getHttpHost()) === 0, 403);
    }

    public function show(Request $request, string $token): Response
    {
        $invoice = $this->find($token);
        // Back from Paystack, or the page was reloaded after paying: settle first so it shows the truth.
        if ($invoice->status === 'SENT' && $invoice->balance() > 0) {
            try {
                $invoice = Invoices::settleOnline($invoice, 1); // just the latest attempt: a page view must stay cheap
            } catch (PaystackFailure $e) {
                report($e);
            }
        }

        $data = app(CurrentBusiness::class)->runFor($invoice->business_id, function () use ($invoice) {
            $settings = InvoiceSettings::first();
            $site = Invoices::site($invoice->business_id);

            return [
                'items' => InvoiceItem::where('invoice_id', $invoice->id)->orderBy('id')->get(),
                'settings' => $settings,
                'brand' => $settings?->business_name ?: $site?->name ?: Business::findOrFail($invoice->business_id)->name,
                'logo' => $site ? Photos::url($site->logo_path) : null,
                'accent' => $site?->accent ?: '#2f5d3a',
                'currency' => Business::findOrFail($invoice->business_id)->currency,
            ];
        });
        $hash = base64_encode(hash('sha256', self::PRINT_JS, true));
        $images = "'self' data:";
        $sample = parse_url((string) Photos::url('x'));
        if (isset($sample['scheme'], $sample['host'])) {
            $images .= " {$sample['scheme']}://{$sample['host']}".(isset($sample['port']) ? ":{$sample['port']}" : '');
        }

        return response()->view('invoice.show', $data + [
            'invoice' => $invoice, 'canPay' => Invoices::canPayOnline($invoice), 'printJs' => self::PRINT_JS,
            'notice' => $request->query('notice') === 'payment' ? "We couldn't start the payment. Try again, or pay the seller directly." : null,
        ])->withHeaders([
            'Content-Security-Policy' => "default-src 'none'; img-src {$images}; style-src 'unsafe-inline'; script-src 'sha256-{$hash}'; form-action 'self' https://checkout.paystack.com; base-uri 'none'; frame-ancestors 'none'",
            'X-Content-Type-Options' => 'nosniff', 'Referrer-Policy' => 'strict-origin-when-cross-origin', 'Cache-Control' => 'private, no-store',
            'X-Robots-Tag' => 'noindex',
        ]);
    }

    public function pay(Request $request, string $token): RedirectResponse
    {
        $this->sameOrigin($request);
        $invoice = $this->find($token);
        $email = $request->validate(['email' => ['nullable', 'email:rfc', 'max:255']])['email'] ?? null;
        $email = $invoice->customer_email ?: $email;
        $page = route('invoice.show', $token);
        if ($email && Invoices::canPayOnline($invoice)) {
            try {
                return redirect()->away(Invoices::startOnline($invoice, $email), 303);
            } catch (PaystackFailure $e) {
                report($e);
            }
        }

        return redirect()->to($page.'?notice=payment', 303);
    }

    public function paid(Request $request, string $token): RedirectResponse
    {
        $invoice = $this->find($token);
        $reference = $request->query('reference');
        abort_unless(is_string($reference) && preg_match('/^SI-[a-z0-9]{26}$/D', $reference), 404);
        try {
            $confirmed = Invoices::confirmOnline($reference);
        } catch (PaystackFailure $e) {
            report($e); // the page will check again when it opens
            $confirmed = null;
        }
        abort_unless($confirmed === null || $confirmed->id === $invoice->id, 404);

        return redirect()->to(route('invoice.show', $token), 303);
    }
}
