<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\TeamController;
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

    Route::middleware('role:OWNER_ADMIN,MANAGER')->group(function () {
        Route::post('warehouses', [WarehouseController::class, 'store']);
        Route::get('staff', [TeamController::class, 'index']);
        Route::post('invites', [TeamController::class, 'invite']);
        Route::put('staff/{userId}/warehouses', [TeamController::class, 'assignWarehouses']);
        Route::delete('staff/{userId}', [TeamController::class, 'remove']);
    });
});
