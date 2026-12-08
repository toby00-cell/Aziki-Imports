<?php

namespace App\Http\Controllers;

use App\Support\Invoices;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** What appears on every invoice: business details, bank account, VAT, terms. */
class InvoiceSettingsController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json(Invoices::settings()->present());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'prefix' => ['sometimes', 'string', 'regex:/^[A-Z0-9]{1,8}$/'],
            'businessName' => ['sometimes', 'nullable', 'string', 'max:160'], 'address' => ['sometimes', 'nullable', 'string', 'max:400'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'], 'email' => ['sometimes', 'nullable', 'email:rfc', 'max:255'],
            'taxId' => ['sometimes', 'nullable', 'string', 'max:40'], 'bankName' => ['sometimes', 'nullable', 'string', 'max:120'],
            'accountName' => ['sometimes', 'nullable', 'string', 'max:160'], 'accountNumber' => ['sometimes', 'nullable', 'digits:10'],
            'vatRateBp' => ['sometimes', 'integer:strict', 'min:0', 'max:5000'], 'vatDefault' => ['sometimes', 'boolean'],
            'dueDays' => ['sometimes', 'integer:strict', 'min:0', 'max:365'], 'terms' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        $columns = ['prefix' => 'prefix', 'businessName' => 'business_name', 'address' => 'address', 'phone' => 'phone', 'email' => 'email',
            'taxId' => 'tax_id', 'bankName' => 'bank_name', 'accountName' => 'account_name', 'accountNumber' => 'account_number',
            'vatRateBp' => 'vat_rate_bp', 'vatDefault' => 'vat_default', 'dueDays' => 'due_days', 'terms' => 'terms'];
        $settings = Invoices::settings();
        foreach ($columns as $field => $column) {
            if (array_key_exists($field, $data)) {
                $settings->{$column} = $data[$field];
            }
        }
        $settings->save();

        return response()->json($settings->present());
    }
}
