<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use App\Support\Monitor;
use App\Support\OrderStock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** The seller's orders. */
class OrderController extends Controller
{
    private function present($orders)
    {
        $items = OrderItem::whereIn('order_id', $orders->pluck('id'))->orderBy('name')->get()->groupBy('order_id');

        return $orders->map(fn (Order $o) => $o->present($items[$o->id] ?? collect()))->values();
    }

    private function one(string $id, array $extra = []): JsonResponse
    {
        return response()->json($this->present(collect([Order::findOrFail($id)]))->first() + $extra);
    }

    public function index(Request $request): JsonResponse
    {
        $status = $request->validate(['status' => ['sometimes', Rule::in(array_keys(Order::STEPS))]])['status'] ?? null;
        $orders = Order::when($status, fn ($q) => $q->where('fulfillment_status', $status))
            ->orderByDesc('created_at')->orderByDesc('id')->limit(200)->get();

        return response()->json($this->present($orders));
    }

    public function show(string $id): JsonResponse
    {
        return $this->one($id);
    }

    /** Moves an order forward. Accepting a pay-on-delivery order deducts its stock. */
    public function status(Request $request, string $id): JsonResponse
    {
        $to = $request->validate(['status' => ['required', Rule::in(['PREPARING', 'READY', 'COMPLETED'])]])['status'];
        Order::findOrFail($id);
        OrderStock::locked($id, function (Order $order, $items) use ($to) {
            abort_if($order->cancelled_at !== null, 409, 'This order was cancelled');
            abort_if(Order::STEPS[$to] <= Order::STEPS[$order->fulfillment_status], 409, 'The order is already past that step');
            abort_if($order->payment_method === 'ONLINE' && ! $order->isPaid(), 409, "This order hasn't been paid for");
            abort_if($to === 'COMPLETED' && ! $order->isPaid(), 409, 'Mark the order as paid first');
            // An order already found short has no claim on units others are holding.
            abort_unless(OrderStock::take($order, $items, $order->holdsStock() && ! $order->stock_issue), 409, 'Not enough stock to fill this order');
            $order->update(['fulfillment_status' => $to, 'stock_issue' => false]);
        });

        return $this->one($id);
    }

    public function markPaid(Request $request, string $id): JsonResponse
    {
        Order::findOrFail($id);
        OrderStock::locked($id, function (Order $order) {
            abort_if($order->cancelled_at !== null, 409, 'This order was cancelled');
            abort_unless($order->payment_method === 'ON_DELIVERY', 409, 'Online payments are confirmed by Paystack');
            abort_if($order->isPaid(), 409, 'Already marked as paid');
            // An order that had lapsed doesn't regain its claim just by being paid; accepting it does.
            abort_if($order->fulfillment_status === 'NEW' && ! $order->holdsStock(), 409, 'Accept the order first, so its stock is checked');
            $order->update(['payment_status' => 'PAID', 'paid_at' => now()]);
        });
        $order = Order::findOrFail($id);
        Monitor::order($request->user()->name." marked order {$order->number} as paid (".Monitor::naira($order->total).')', $request->user(), false, $order->total, $order->id);

        return $this->one($id);
    }

    public function cancel(Request $request, string $id): JsonResponse
    {
        $reason = $request->validate(['reason' => ['required', 'string', 'max:300']])['reason'];
        Order::findOrFail($id);
        $paid = OrderStock::locked($id, function (Order $order, $items) use ($reason, $request) {
            abort_if($order->cancelled_at !== null, 409, 'Already cancelled');
            abort_if($order->fulfillment_status === 'COMPLETED', 409, "A completed order can't be cancelled");
            OrderStock::giveBack($order, $items, $request->user()->id);
            $order->update(['cancelled_at' => now(), 'cancel_reason' => $reason, 'stock_issue' => false]);

            return $order->isPaid();
        });

        $order = Order::findOrFail($id);
        Monitor::order($request->user()->name." cancelled order {$order->number} (".Monitor::naira($order->total)."): {$reason}", $request->user(), true, $order->total, $order->id);

        return $this->one($id, ['refundNeeded' => $paid]);
    }
}
