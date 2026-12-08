<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use App\Support\Paystack;
use App\Support\Photos;
use App\Support\Plans;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class StoreSite extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'slug', 'name', 'template', 'accent', 'announcement', 'banner_title', 'banner_text',
        'banner_path', 'logo_path', 'whatsapp', 'phone', 'address', 'hours', 'delivery_info', 'returns_info', 'published_at', 'first_published_at', 'whatsapp_enabled', 'pickup_enabled', 'pay_on_delivery', 'payout_bank_code',
        'payout_bank_name', 'payout_account_name', 'payout_last4', 'paystack_subaccount'];

    protected function casts(): array
    {
        return ['published_at' => 'datetime', 'first_published_at' => 'datetime', 'pickup_enabled' => 'boolean', 'pay_on_delivery' => 'boolean', 'whatsapp_enabled' => 'boolean'];
    }

    /** The WhatsApp number shoppers may use, only if the seller switched it on. */
    public function getChatAttribute(): ?string
    {
        return $this->whatsapp_enabled && $this->whatsapp ? $this->whatsapp : null;
    }

    /** Whether a shopper could actually buy here. */
    public function canTakeOrders(): bool
    {
        return $this->pay_on_delivery || Paystack::acceptsFor($this) || $this->chat !== null;
    }

    public function theme(): array
    {
        // A plan that no longer includes the chosen template shows the free one. The choice is kept for when they upgrade.
        return config('store_themes.'.Plans::template($this->business_id, $this->template));
    }

    public function present(): array
    {
        return [
            'slug' => $this->slug, 'name' => $this->name, 'template' => $this->template ?: 'MARKET',
            'accent' => $this->accent ?: $this->theme()['accent'],
            'announcement' => $this->announcement, 'bannerTitle' => $this->banner_title, 'bannerText' => $this->banner_text,
            'banner' => Photos::url($this->banner_path), 'logo' => Photos::url($this->logo_path),
            'whatsapp' => $this->whatsapp, 'whatsappEnabled' => (bool) $this->whatsapp_enabled, 'phone' => $this->phone, 'address' => $this->address, 'hours' => $this->hours,
            'deliveryInfo' => $this->delivery_info, 'returnsInfo' => $this->returns_info,
            'pickupEnabled' => $this->pickup_enabled ?? true, 'payOnDelivery' => $this->pay_on_delivery ?? false,
            'deliveryAreas' => $this->exists ? DeliveryArea::orderBy('position')->orderBy('name')->get()->map->present()->values() : [],
            'payout' => $this->paystack_subaccount ? ['bankName' => $this->payout_bank_name, 'accountName' => $this->payout_account_name, 'last4' => $this->payout_last4] : null,
            'onlinePayments' => Paystack::acceptsFor($this),
            'published' => $this->published_at !== null, 'addressLocked' => $this->first_published_at !== null, 'url' => route('store.home', $this->slug),
        ];
    }
}
