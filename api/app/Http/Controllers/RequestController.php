<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\StockTransaction;
use App\Models\WithdrawalRequest;
use App\Support\Access;
use App\Support\CurrentBusiness;
use App\Support\Stock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Staff ask to take stock out; an owner or manager decides. */
class RequestController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function listing()
    {
        return WithdrawalRequest::with(['product', 'warehouse', 'requestedBy', 'decidedBy'])
            ->orderByDesc('created_at')->orderByDesc('id');
    }

    public function index(): JsonResponse
    {
        return response()->json($this->listing()->get()->map->present());
    }

    public function pending(): JsonResponse
    {
        return response()->json($this->listing()->where('status', 'PENDING')->get()->map->present());
    }

    public function mine(Request $request): JsonResponse
    {
        return response()->json($this->listing()->where('requested_by_id', $request->user()->id)->get()->map->present());
    }

    public function store(Request $request): JsonResponse
    {
        // Owners and managers withdraw directly, so nobody files and approves their own request.
        abort_unless($this->current->role() === 'STAFF', 403, 'Only staff submit requests. Use a direct withdrawal instead.');

        $data = $request->validate([
            'warehouseId' => ['required', 'string', Access::owned('warehouses')],
            'productId' => ['required', 'string', Access::owned('products')],
            'quantity' => Stock::quantityRules(),
            'reason' => ['required', 'string', 'max:500'],
            'receiptImage' => ['required', 'string', 'starts_with:data:image/', 'max:5000000'],
        ]);
        Access::requireWarehouse($request->user(), $data['warehouseId']);

        $created = DB::transaction(function () use ($data, $request) {
            $wr = WithdrawalRequest::create([
                'warehouse_id' => $data['warehouseId'], 'product_id' => $data['productId'], 'quantity' => $data['quantity'],
                'reason' => $data['reason'], 'receipt_image' => $data['receiptImage'], 'requested_by_id' => $request->user()->id,
            ]);
            $wr->load(['product', 'warehouse', 'requestedBy']);
            Notification::create([
                'type' => 'REQUEST', 'request_id' => $wr->id,
                'message' => mb_substr("{$wr->requestedBy->name} requested to take out {$wr->quantity} {$wr->product->name} from {$wr->warehouse->name}", 0, 500),
            ]);

            return $wr;
        });

        return response()->json($created->present(), 201);
    }

    /** Locks the request so only one of two simultaneous decisions wins. */
    private function claim(string $id): WithdrawalRequest
    {
        $wr = WithdrawalRequest::whereKey($id)->lockForUpdate()->firstOrFail();
        abort_unless($wr->status === 'PENDING', 409, 'This request was already decided');

        return $wr;
    }

    public function approve(Request $request, string $id): JsonResponse
    {
        $result = DB::transaction(function () use ($request, $id) {
            $wr = $this->claim($id);
            abort_if($wr->requested_by_id === $request->user()->id, 403, 'You cannot approve your own request');

            $product = Stock::lockProduct($wr->product_id);
            $newLevel = Stock::take($wr->warehouse_id, $wr->product_id, (int) $wr->quantity);
            $wr->update(['status' => 'APPROVED', 'decided_by_id' => $request->user()->id, 'decided_at' => now()]);

            $transaction = StockTransaction::create([
                'warehouse_id' => $wr->warehouse_id, 'product_id' => $wr->product_id, 'direction' => 'OUT',
                'quantity' => (int) $wr->quantity, 'reason' => $wr->reason, 'source' => 'STAFF_REQUEST',
                'requested_by_id' => $wr->requested_by_id, 'approved_by_id' => $request->user()->id,
                'receipt_image' => $wr->receipt_image, 'request_id' => $wr->id,
            ]);
            Notification::create([
                'type' => 'REQUEST_APPROVED', 'target_user_id' => $wr->requested_by_id, 'request_id' => $wr->id,
                'message' => "Your request to take out {$wr->quantity} units was approved",
            ]);
            Stock::checkAlerts($product, $wr->warehouse_id, $transaction);

            return ['transaction' => $transaction->present(), 'newLevel' => $newLevel];
        }, 3);

        return response()->json($result);
    }

    public function reject(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['note' => ['nullable', 'string', 'max:300']]);
        $note = $data['note'] ?? null;

        DB::transaction(function () use ($request, $id, $note) {
            $wr = $this->claim($id);
            $wr->update(['status' => 'REJECTED', 'decided_by_id' => $request->user()->id, 'decided_at' => now(), 'decision_note' => $note]);
            Notification::create([
                'type' => 'REQUEST_REJECTED', 'target_user_id' => $wr->requested_by_id, 'request_id' => $wr->id,
                'message' => "Your request to take out {$wr->quantity} units was rejected".($note ? ": {$note}" : ''),
            ]);
        }, 3);

        return response()->json(['ok' => true]);
    }
}
