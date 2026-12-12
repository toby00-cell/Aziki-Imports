<?php

use App\Http\Controllers\PublicInvoiceController;
use App\Http\Controllers\PublicReportController;
use App\Http\Middleware\RecordVisit;
use App\Http\Controllers\StorefrontController;
use App\Http\Controllers\StoreOrderController;
use Illuminate\Support\Facades\Route;

// Public store pages. Deliberately outside the "web" group: no sessions.
Route::get('s/{store}', [StorefrontController::class, 'home'])->middleware(RecordVisit::class)->name('store.home');
Route::get('s/{store}/p/{listing}', [StorefrontController::class, 'product'])->middleware(RecordVisit::class)->name('store.product');

Route::get('s/{store}/cart', [StoreOrderController::class, 'bag'])->name('store.cart');
Route::post('s/{store}/cart', [StoreOrderController::class, 'change'])->middleware('throttle:60,1,bag')->name('store.cart.change');
Route::post('s/{store}/checkout', [StoreOrderController::class, 'checkout'])->middleware('throttle:20,1,checkout')->name('store.checkout');
Route::get('s/{store}/order/{token}', [StoreOrderController::class, 'order'])->name('store.order');
Route::post('s/{store}/order/{token}/pay', [StoreOrderController::class, 'pay'])->middleware('throttle:10,1,pay')->name('store.pay');
Route::get('s/{store}/paid', [StoreOrderController::class, 'paid'])->middleware('throttle:30,1,paid')->name('store.paid');

// The customer's invoice page, by its private link.
Route::get('i/{token}', [PublicInvoiceController::class, 'show'])->middleware('throttle:60,1,invoice')->name('invoice.show');
Route::post('i/{token}/pay', [PublicInvoiceController::class, 'pay'])->middleware('throttle:10,1,invoice-pay')->name('invoice.pay');
Route::get('i/{token}/paid', [PublicInvoiceController::class, 'paid'])->middleware('throttle:30,1,invoice-paid')->name('invoice.paid');

// The accountant's read-only report, by its private link.
Route::get('a/{token}', [PublicReportController::class, 'show'])->middleware('throttle:60,1,accountant')->name('accountant.show');
Route::get('a/{token}/csv', [PublicReportController::class, 'csv'])->middleware('throttle:30,1,accountant-csv')->name('accountant.csv');
