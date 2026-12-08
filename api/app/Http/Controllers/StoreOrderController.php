<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use App\Support\Cart;
use App\Support\Checkout;
use App\Support\CheckoutProblem;
use App\Support\Money;
use App\Support\Payments;
use App\Support\Paystack;
use App\Support\PaystackFailure;
use App\Support\Storefront;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** The shopper's side of ordering: bag, checkout, payment and the order page. */
class StoreOrderController extends PublicStoreController
{
    public function bag(Request $request, string $store): Response
    {
        [$shop, $data] = $this->open($request, $store);

        return $this->bagPage($request, $shop, $data, Cart::read($request, $shop->site));
    }

    private function bagPage(Request $request, Storefront $shop, array $data, array $items, array $problems = [], array $input = [], int $status = 200): Response
    {
        $lines = Cart::lines($shop, $items);
        $kept = array_intersect_key($items, array_flip(array_column($lines, 'id')));
        $removed = count($kept) < count($items);
        if ($removed) {
            $problems[] = 'Something in your bag is no longer on sale, so it was removed.';
        }
        $subtotal = array_sum(array_column($lines, 'total'));
        $site = $shop->site;
        $message = "Hello, I want to order:\n".collect($lines)->map(fn ($l) => "{$l->quantity} x {$l->listing->name}"
            .($l->options ? " ({$l->options})" : '').' - '.Money::format($l->total, $data['currency']))->implode("\n")
            ."\nTotal: ".Money::format($subtotal, $data['currency']);

        $response = $this->page('store.cart', ['bag' => array_sum($kept)] + $data + [
            'lines' => $lines, 'subtotal' => $subtotal, 'areas' => $shop->deliveryAreas(),
            'online' => Paystack::acceptsFor($site), 'onDelivery' => (bool) $site->pay_on_delivery,
            'problems' => $problems, 'input' => $input, 'whatsappText' => $message,
            'clientKey' => Str::random(32), 'notice' => $this->notice($request),
        ], $status);

        return $removed ? $response->withCookie(Cart::cookie($request, $site, $kept)) : $response;
    }

    /** Adds to the bag, or changes how many of a line are in it. */
    public function change(Request $request, string $store): RedirectResponse
    {
        $this->sameOrigin($request);
        [$shop, $data] = $this->open($request, $store);
        abort_unless($data['canOrder'], 403);
        $site = $shop->site;

        $id = is_string($request->input('product')) ? $request->input('product') : '';
        $adding = $request->input('do') !== 'set';
        $quantity = max(0, min(Cart::MAX_QUANTITY, (int) (is_scalar($request->input('quantity', 1)) ? $request->input('quantity', 1) : 1)));
        $items = Cart::read($request, $site);
        $notice = null;

        if (! $adding && $quantity === 0) {
            unset($items[$id]);
        } else {
            $line = Cart::lines($shop, [$id => 1])[0] ?? null;
            abort_unless($line, 404);
            $wanted = $adding ? ($items[$id] ?? 0) + max(1, $quantity) : $quantity;
            $allowed = min($wanted, Cart::MAX_QUANTITY, $line->units);
            if (! isset($items[$id]) && count($items) >= Cart::MAX_LINES) {
                $notice = 'limit';
            } elseif ($allowed < 1) {
                unset($items[$id]);
                $notice = 'soldout';
            } else {
                $items[$id] = $allowed;
                $notice = $allowed < $wanted ? 'limit' : ($adding ? 'added' : null);
            }
        }

        return redirect()->to($this->returnTo($request, $site->slug, $notice), 303)->withCookie(Cart::cookie($request, $site, $items));
    }

    /** Only ever returns to a page of this store. */
    private function returnTo(Request $request, string $slug, ?string $notice): string
    {
        $back = $request->input('back');
        $safe = is_string($back) && preg_match('#^/s/'.preg_quote($slug, '#').'(/p/[a-z0-9-]+)?(\?[A-Za-z0-9=&%+._-]*)?$#D', $back);
        $target = $safe ? $back : "/s/{$slug}/cart";
        [$path, $query] = array_pad(explode('?', $target, 2), 2, '');
        parse_str($query, $params);
        unset($params['notice']);
        if ($notice) {
            $params['notice'] = $notice;
        }

        return url($path).($params ? '?'.http_build_query($params) : '');
    }

    public function checkout(Request $request, string $store): Response|RedirectResponse
    {
        $this->sameOrigin($request);
        [$shop, $data] = $this->open($request, $store);
        abort_unless($data['canOrder'], 403);
        $site = $shop->site;
        $items = Cart::read($request, $site);

        $input = collect($request->only(['name', 'phone', 'email', 'delivery', 'address', 'note', 'payment', 'key']))
            ->filter(fn ($v) => is_string($v))->all();
        if (isset($input['phone'])) {
            // One spelling per number: 080..., 23480... and +23480... are the same phone.
            $input['phone'] = preg_replace(['/[\s()\-.]/', '/^(?:\+?234|0)(\d{10})$/D'], ['', '+234$1'], $input['phone']);
        }
        $methods = array_keys(array_filter(['ONLINE' => Paystack::acceptsFor($site), 'ON_DELIVERY' => (bool) $site->pay_on_delivery]));
        $delivering = ($input['delivery'] ?? '') !== 'pickup';

        $validator = Validator::make($input, [
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'regex:/^\+?\d{7,15}$/D'],
            'email' => [($input['payment'] ?? '') === 'ONLINE' ? 'required' : 'nullable', 'email', 'max:200'],
            'delivery' => ['required', 'max:32'],
            'address' => [$delivering ? 'required' : 'nullable', 'max:500'],
            'note' => ['nullable', 'max:500'],
            'payment' => ['required', Rule::in($methods)],
            'key' => ['required', 'alpha_num', 'size:32'],
        ], [
            'phone.regex' => 'Enter a phone number such as 08012345678.',
            'email.required' => 'Enter your email address to pay online.',
            'address.required' => 'Enter the delivery address.',
            'delivery.required' => 'Choose delivery or pick-up.',
            'payment.required' => 'Choose how to pay.',
            'payment.in' => 'That way of paying isn\'t available.',
        ]);
        if ($validator->fails()) {
            return $this->bagPage($request, $shop, $data, $items, $validator->errors()->all(), $input, 422);
        }

        // Anything withdrawn from sale is taken out and pointed to, before ordering.
        if (count(Cart::lines($shop, $items)) < count($items)) {
            return $this->bagPage($request, $shop, $data, $items, [], $input, 409);
        }

        try {
            $order = Checkout::place($site, $items, [
                'name' => $input['name'], 'phone' => $input['phone'], 'email' => ($input['email'] ?? null) ?: null,
                'address' => ($input['address'] ?? null) ?: null, 'note' => ($input['note'] ?? null) ?: null,
                'delivery_area_id' => $delivering ? $input['delivery'] : null,
                'payment_method' => $input['payment'], 'client_key' => $input['key'],
            ]);
        } catch (CheckoutProblem $e) {
            return $this->bagPage($request, $shop, $data, $items, [$e->getMessage()], $input, 409);
        }

        $page = route('store.order', [$site->slug, $order->token]);
        // A form sent again later must not open payment for a cancelled or lapsed order.
        if ($order->payment_method === 'ONLINE' && ! $order->isPaid() && $order->holdsStock()) {
            try {
                $page = Payments::start($site, $order);
            } catch (PaystackFailure $e) {
                report($e);
                $page .= '?notice=payment';
            }
        }

        return redirect()->away($page, 303)->withCookie(Cart::cookie($request, $site, []));
    }

    /** The buyer's order, reachable only with its long private link, even if the store is later closed. */
    private function find(string $store, string $token): array
    {
        $site = Storefront::find($store);
        abort_unless($site, 404);
        $order = Order::withoutGlobalScope('business')->where('business_id', $site->business_id)->where('token', $token)->firstOrFail();

        return [$site, $order];
    }

    public function order(Request $request, string $store, string $token): Response
    {
        [$site, $order] = $this->find($store, $token);
        $theme = $site->theme();
        $items = OrderItem::withoutGlobalScope('business')->where('business_id', $site->business_id)->where('order_id', $order->id)->orderBy('name')->get();
        $shop = new Storefront($site);

        return $this->page('store.order', [
            'site' => $site, 'theme' => $theme, 'accent' => $site->accent ?: $theme['accent'], 'currency' => 'NGN',
            'isPreview' => false, 'keep' => [], 'private' => true, 'categories' => $shop->categories(),
            'canOrder' => $site->published_at !== null, 'bag' => array_sum(Cart::read($request, $site)),
            'order' => $order, 'items' => $items, 'notice' => $this->notice($request),
            'canPay' => $order->payment_method === 'ONLINE' && ! $order->isPaid() && ! $order->cancelled_at
                && $order->holdsStock() && Paystack::acceptsFor($site),
        ]);
    }

    /** Another go at paying, while the items are still held. */
    public function pay(Request $request, string $store, string $token): RedirectResponse
    {
        $this->sameOrigin($request);
        [$site, $order] = $this->find($store, $token);
        $page = route('store.order', [$site->slug, $order->token]);
        // An earlier attempt may have gone through without us hearing. Never charge twice.
        $order = Payments::settle($order);
        if ($order->payment_method === 'ONLINE' && ! $order->isPaid() && $order->holdsStock() && Paystack::acceptsFor($site)) {
            try {
                return redirect()->away(Payments::start($site, $order), 303);
            } catch (PaystackFailure $e) {
                report($e);
                $page .= '?notice=payment';
            }
        }

        return redirect()->to($page, 303);
    }

    /** Where Paystack sends the shopper back. Nothing in the address is trusted. */
    public function paid(Request $request, string $store): RedirectResponse
    {
        $site = Storefront::find($store);
        abort_unless($site, 404);
        $reference = $request->query('reference');
        abort_unless(is_string($reference) && preg_match('/^SW-[a-z0-9]{26}$/D', $reference), 404);
        try {
            $order = Payments::confirm($reference);
        } catch (PaystackFailure $e) {
            report($e);
            $order = \App\Models\OrderPayment::withoutGlobalScope('business')->where('reference', $reference)->first();
            $order = $order ? Order::withoutGlobalScope('business')->find($order->order_id) : null;
        }
        abort_unless($order && $order->business_id === $site->business_id, 404);

        return redirect()->to(route('store.order', [$site->slug, $order->token]), 303);
    }
}
