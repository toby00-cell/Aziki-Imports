<?php

use App\Http\Controllers\AlertController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReconciliationController;
use App\Http\Controllers\RequestController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\WarehouseController;
use Illuminate\Support\Facades\Route;

Route::get('health', fn () => ['ok' => true]);

Route::post('auth/register', [AuthController::class, 'register']);
Route::post('auth/start-login', [AuthController::class, 'startLogin']);
Route::post('auth/verify-code', [AuthController::class, 'verifyCode']);
Route::post('invites/accept', [TeamController::class, 'accept']);

Route::middleware(['auth:sanctum', 'business'])->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::get('warehouses', [WarehouseController::class, 'index']);
    Route::get('warehouses/{id}/inventory', [WarehouseController::class, 'inventory']);
    Route::get('warehouses-summary', [WarehouseController::class, 'summary']);

    Route::get('products', [ProductController::class, 'index']);
    Route::get('transactions', [TransactionController::class, 'index']);
    Route::get('transactions/current-stock', [TransactionController::class, 'currentStock']);
    Route::get('requests/mine', [RequestController::class, 'mine']);
    Route::post('requests', [RequestController::class, 'store']);
    Route::get('alerts', [AlertController::class, 'index']);
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::post('notifications/{id}/read', [NotificationController::class, 'read']);

    Route::middleware('role:OWNER_ADMIN,MANAGER')->group(function () {
        Route::post('warehouses', [WarehouseController::class, 'store']);
        Route::get('staff', [TeamController::class, 'index']);
        Route::post('invites', [TeamController::class, 'invite']);
        Route::put('staff/{userId}/warehouses', [TeamController::class, 'assignWarehouses']);
        Route::delete('staff/{userId}', [TeamController::class, 'remove']);

        Route::post('products', [ProductController::class, 'store']);
        Route::put('products/{id}', [ProductController::class, 'update']);
        Route::delete('products/{id}', [ProductController::class, 'destroy']);
        Route::post('transactions/withdrawals', [TransactionController::class, 'withdraw']);
        Route::post('transactions/imports', [TransactionController::class, 'import']);
        Route::get('requests', [RequestController::class, 'index']);
        Route::get('requests/pending', [RequestController::class, 'pending']);
        Route::post('requests/{id}/approve', [RequestController::class, 'approve']);
        Route::post('requests/{id}/reject', [RequestController::class, 'reject']);
        Route::get('reconciliation', [ReconciliationController::class, 'index']);
        Route::post('reconciliation', [ReconciliationController::class, 'store']);
        Route::post('alerts/{id}/review', [AlertController::class, 'review']);
    });
});
