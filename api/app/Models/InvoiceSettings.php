<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class InvoiceSettings extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $table = 'invoice_settings';

    protected $fillable = ['business_id', 'prefix', 'next_number', 'business_name', 'address', 'phone', 'email', 'tax_id', 'bank_name',
        'account_name', 'account_number', 'vat_rate_bp', 'vat_default', 'due_days', 'terms'];

    protected function casts(): array
    {
        return ['vat_default' => 'boolean', 'next_number' => 'integer', 'vat_rate_bp' => 'integer', 'due_days' => 'integer'];
    }

    public function present(): array
    {
        return ['prefix' => $this->prefix, 'nextNumber' => $this->next_number, 'businessName' => $this->business_name,
            'address' => $this->address, 'phone' => $this->phone, 'email' => $this->email, 'taxId' => $this->tax_id,
            'bankName' => $this->bank_name, 'accountName' => $this->account_name, 'accountNumber' => $this->account_number,
            'vatRateBp' => $this->vat_rate_bp, 'vatDefault' => $this->vat_default, 'dueDays' => $this->due_days, 'terms' => $this->terms];
    }
}
