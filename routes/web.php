<?php

use App\Http\Controllers\ArpController;
use App\Http\Controllers\ComputerSpecController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\LoginLogController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    // Computer Parts Inventory Routes
    Route::get('products', [ProductController::class, 'index']);
    Route::post('products', [ProductController::class, 'store']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);
    Route::post('products/{product}/adjust', [ProductController::class, 'adjustStock']);
    Route::get('movements', [ProductController::class, 'movements']);

    // Arp Class
    Route::get('arp', [ArpController::class, 'index']);

    // Login Activity Logs Routes
    Route::get('login-logs', [LoginLogController::class, 'index']);
    Route::post('login-logs', [LoginLogController::class, 'store']);

    // Computer Specifications Routes
    Route::get('computer-specs', [ComputerSpecController::class, 'index']);
    Route::post('computer-specs', [ComputerSpecController::class, 'store']);
    Route::get('computer-specs/export', [ComputerSpecController::class, 'exportCsv']);

    // Login
    Route::post('/login', [SessionController::class, 'login']);
    Route::get('/user', [SessionController::class, 'user']);
    Route::post('/logout', [SessionController::class, 'logout']);
    // User Module Routes
    Route::get('users', [UserController::class, 'index']);
    Route::post('users', [UserController::class, 'store']);
    Route::put('users/{user}', [UserController::class, 'update']);
    Route::delete('users/{user}', [UserController::class, 'destroy']);

    // TODO: Placeholder Employee Routes. Replace with real Employee module routes later.
    Route::get('employees', [EmployeeController::class, 'index']);
    Route::post('employees', [EmployeeController::class, 'store']);
});

    Route::get('/sanctum/csrf-cookie', function () {
        return response()->noContent();
    });

    Route::fallback(function () {
        return view('app');
    });
