<?php

use App\Http\Controllers\LoginLogController;
use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    // Product Routes
    Route::get('products', [ProductController::class, 'index']);
    Route::post('products', [ProductController::class, 'store']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);
    Route::post('products/{product}/adjust', [ProductController::class, 'adjustStock']);
    Route::get('movements', [ProductController::class, 'movements']);

    // Login Activity Logs Routes
    Route::get('login-logs', [LoginLogController::class, 'index']);
    Route::post('login-logs', [LoginLogController::class, 'store']);
});

Route::fallback(function () {
    return view('app');
});
