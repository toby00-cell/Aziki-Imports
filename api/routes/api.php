<?php

use App\Http\Controllers\AlertController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\InvoiceSettingsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BusinessTypeController;
use App\Http\Controllers\CheckoutSettingsController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\MonitorController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ReferralController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\TaxController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaystackWebhookController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReconciliationController;
use App\Http\Controllers\MoneyController;
use App\Http\Controllers\RequestController;
use App\Http\Controllers\RestockController;
use App\Http\Controllers\StoreController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\VisitorController;
use App\Http\Controllers\WarehouseController;
use Illuminate\Support\Facades\Route;

Route::get('health', fn () => ['ok' => true]);

Route::post('auth/register', [AuthController::class, 'register']);
Route::post('auth/start-login', [AuthController::class, 'startLogin']);
Route::post('auth/verify-code', [AuthController::class, 'verifyCode']);
Route::post('invites/accept', [TeamController::class, 'accept']);
Route::post('paystack/webhook', PaystackWebhookController::class);

Route::middleware(['auth:sanctum', 'business'])->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::get('warehouses', [WarehouseController::class, 'index']);
    Route::get('warehouses/{id}/inventory', [WarehouseController::class, 'inventory']);
    Route::get('warehouses-summary', [WarehouseController::class, 'summary']);

    Route::get('products', [ProductController::class, 'index']);
    Route::get('products/expiring', [ProductController::class, 'expiring']);
    Route::get('business-type', [BusinessTypeController::class, 'show']);
    Route::put('business-type', [BusinessTypeController::class, 'update'])->middleware('role:OWNER_ADMIN');
    Route::get('transactions', [TransactionController::class, 'index']);
    Route::get('transactions/current-stock', [TransactionController::class, 'currentStock']);
    Route::middleware('plan:requests')->group(function () {
        Route::get('requests/mine', [RequestController::class, 'mine']);
        Route::post('requests', [RequestController::class, 'store']);
    });
    Route::get('alerts', [AlertController::class, 'index']);
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::post('notifications/{id}/read', [NotificationController::class, 'read']);

    Route::middleware('role:OWNER_ADMIN,MANAGER')->group(function () {
        Route::post('warehouses', [WarehouseController::class, 'store']);
        Route::get('staff', [TeamController::class, 'index']);
        Route::post('invites', [TeamController::class, 'invite']);
        Route::get('invites', [TeamController::class, 'invites']);
        Route::delete('invites/{id}', [TeamController::class, 'revokeInvite']);
        Route::put('staff/{userId}/role', [TeamController::class, 'setRole']);
        Route::put('staff/{userId}/warehouses', [TeamController::class, 'assignWarehouses']);
        Route::delete('staff/{userId}', [TeamController::class, 'remove']);

        Route::post('products', [ProductController::class, 'store']);
        Route::put('products/{id}', [ProductController::class, 'update']);
        Route::delete('products/{id}', [ProductController::class, 'destroy']);
        Route::post('transactions/withdrawals', [TransactionController::class, 'withdraw']);
        Route::post('transactions/imports', [TransactionController::class, 'import']);
        Route::middleware('plan:requests')->group(function () {
            Route::get('requests', [RequestController::class, 'index']);
            Route::get('requests/pending', [RequestController::class, 'pending']);
            Route::post('requests/{id}/approve', [RequestController::class, 'approve']);
            Route::post('requests/{id}/reject', [RequestController::class, 'reject']);
        });
        Route::middleware('plan:advanced')->group(function () {
            Route::get('reconciliation', [ReconciliationController::class, 'index']);
            Route::post('reconciliation', [ReconciliationController::class, 'store']);
        });
        Route::post('alerts/{id}/review', [AlertController::class, 'review']);

        Route::get('store', [StoreController::class, 'show']);
        Route::put('store', [StoreController::class, 'update']);
        Route::post('store/publish', [StoreController::class, 'publish']);
        Route::post('store/unpublish', [StoreController::class, 'unpublish']);
        Route::post('store/images/{kind}', [StoreController::class, 'uploadImage'])->whereIn('kind', ['logo', 'banner']);
        Route::delete('store/images/{kind}', [StoreController::class, 'removeImage'])->whereIn('kind', ['logo', 'banner']);

        Route::put('store/delivery', [CheckoutSettingsController::class, 'delivery']);
        Route::middleware('role:OWNER_ADMIN')->group(function () {
            Route::get('store/banks', [CheckoutSettingsController::class, 'banks']);
            Route::post('store/payout/resolve', [CheckoutSettingsController::class, 'resolve'])->middleware('throttle:10,1,resolve');
            Route::put('store/payout', [CheckoutSettingsController::class, 'payout'])->middleware('throttle:5,1,payout');

            Route::get('billing', [BillingController::class, 'show']);
            Route::post('billing/checkout', [BillingController::class, 'checkout'])->middleware('throttle:10,1,billing');
            Route::post('billing/confirm', [BillingController::class, 'confirm'])->middleware('throttle:30,1,billing-confirm');
            Route::post('billing/auto-renew', [BillingController::class, 'autoRenew']);
        });

        Route::get('orders', [OrderController::class, 'index']);
        Route::get('orders/{id}', [OrderController::class, 'show']);
        Route::post('orders/{id}/status', [OrderController::class, 'status']);
        Route::post('orders/{id}/paid', [OrderController::class, 'markPaid']);
        Route::post('orders/{id}/cancel', [OrderController::class, 'cancel']);

        Route::get('listings', [ListingController::class, 'index']);
        Route::post('listings', [ListingController::class, 'store']);
        Route::get('listings/{id}', [ListingController::class, 'show']);
        Route::put('listings/{id}', [ListingController::class, 'update']);
        Route::delete('listings/{id}', [ListingController::class, 'destroy']);
        Route::post('listings/{id}/variants', [ListingController::class, 'storeVariant']);
        Route::put('listings/{id}/variants/{productId}', [ListingController::class, 'updateVariant']);
        Route::delete('listings/{id}/variants/{productId}', [ListingController::class, 'destroyVariant']);
        Route::post('listings/{id}/photos', [ListingController::class, 'storePhoto']);
        Route::put('listings/{id}/photos/order', [ListingController::class, 'orderPhotos']);

        // Invoices. Reading is always open, so records stay viewable if a plan ends; writing needs Starter or Business.
        Route::get('invoices', [InvoiceController::class, 'index']);
        Route::get('invoices/{id}', [InvoiceController::class, 'show']);
        Route::get('customers', [CustomerController::class, 'index']);
        Route::get('invoice-settings', [InvoiceSettingsController::class, 'show']);
        Route::middleware('plan:invoices')->group(function () {
            Route::post('invoices', [InvoiceController::class, 'store']);
            Route::put('invoices/{id}', [InvoiceController::class, 'update']);
            Route::delete('invoices/{id}', [InvoiceController::class, 'destroy']);
            Route::post('invoices/{id}/send', [InvoiceController::class, 'send']);
            Route::post('invoices/{id}/void', [InvoiceController::class, 'void']);
            Route::post('invoices/{id}/payments', [InvoiceController::class, 'pay']);
            Route::delete('invoices/{id}/payments/{paymentId}', [InvoiceController::class, 'unpay']);
            Route::post('invoices/{id}/email', [InvoiceController::class, 'email'])->middleware('throttle:20,1,invoice-email');
            Route::post('customers', [CustomerController::class, 'store']);
            Route::put('customers/{id}', [CustomerController::class, 'update']);
            Route::delete('customers/{id}', [CustomerController::class, 'destroy']);
            Route::put('invoice-settings', [InvoiceSettingsController::class, 'update']);
        });
        Route::middleware(['role:OWNER_ADMIN', 'plan:money'])->group(function () {
            Route::get('expenses', [MoneyController::class, 'expenses']);
            Route::post('expenses', [MoneyController::class, 'addExpense']);
            Route::put('expenses/{id}', [MoneyController::class, 'updateExpense']);
            Route::delete('expenses/{id}', [MoneyController::class, 'deleteExpense']);
            Route::get('bills', [MoneyController::class, 'bills']);
            Route::post('bills', [MoneyController::class, 'addBill']);
            Route::put('bills/{id}', [MoneyController::class, 'updateBill']);
            Route::delete('bills/{id}', [MoneyController::class, 'deleteBill']);
            Route::post('bills/{id}/pay', [MoneyController::class, 'payBill']);
            Route::get('money/summary', [MoneyController::class, 'summary']);
            Route::get('money/settings', [MoneyController::class, 'settings']);
            Route::put('money/settings', [MoneyController::class, 'saveSettings']);
            Route::get('money/forecast', [MoneyController::class, 'forecast'])->middleware('plan:forecast');
        });
        Route::middleware(['role:OWNER_ADMIN', 'plan:report'])->group(function () {
            Route::get('report', [ReportController::class, 'show']);
            Route::get('report/csv', [ReportController::class, 'csv']);
            Route::post('report/open', [ReportController::class, 'open'])->middleware('throttle:30,1,report-open');
            Route::get('accountant-links', [ReportController::class, 'links']);
            Route::post('accountant-links', [ReportController::class, 'addLink'])->middleware('throttle:20,1,accountant-link');
            Route::delete('accountant-links/{id}', [ReportController::class, 'revoke']);
        });
        Route::middleware(['role:OWNER_ADMIN', 'plan:tax'])->group(function () {
            Route::get('tax', [TaxController::class, 'show']);
            Route::put('tax/profile', [TaxController::class, 'saveProfile']);
            Route::post('tax/check', [TaxController::class, 'check']);
        });
        Route::get('restock', [RestockController::class, 'show'])->middleware('plan:restock');
        Route::get('visitors', [VisitorController::class, 'show'])->middleware(['role:OWNER_ADMIN', 'plan:visitors']);
        Route::get('referral', [ReferralController::class, 'show'])->middleware('role:OWNER_ADMIN');

        // Owner monitoring. The feed and daily summary are on Starter and up; staff reports and alert settings on Business.
        Route::middleware('role:OWNER_ADMIN')->group(function () {
            Route::middleware('plan:activity')->group(function () {
                Route::get('monitor/feed', [MonitorController::class, 'feed']);
                Route::get('monitor/summary', [MonitorController::class, 'summary']);
            });
            Route::middleware('plan:alerts')->group(function () {
                Route::get('monitor/staff', [MonitorController::class, 'staff']);
                Route::get('monitor/settings', [MonitorController::class, 'settings']);
                Route::put('monitor/settings', [MonitorController::class, 'saveSettings']);
            });
        });
        Route::delete('listings/{id}/photos/{photoId}', [ListingController::class, 'destroyPhoto']);
    });
});
