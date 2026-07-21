<?php

use App\Http\Controllers\ArpController;
use App\Http\Controllers\ComputerSpecController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\LoginLogController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::get('arp', [ArpController::class, 'index']);

    // Computer Parts Inventory Routes
    Route::get('products', [ProductController::class, 'index']);
    Route::post('products', [ProductController::class, 'store']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);
    Route::post('products/{product}/adjust', [ProductController::class, 'adjustStock']);
    Route::get('movements', [ProductController::class, 'movements']);

    // Employee Routes
    Route::get('employees', [EmployeeController::class, 'index']);
    Route::post('employees', [EmployeeController::class, 'store']);
    Route::put('employees/{employee}', [EmployeeController::class, 'update']);
    Route::delete('employees/{employee}', [EmployeeController::class, 'destroy']);

    // User Management Routes
    Route::get('users', [UserController::class, 'index']);
    Route::post('users', [UserController::class, 'store']);
    Route::put('users/{user}', [UserController::class, 'update']);
    Route::delete('users/{user}', [UserController::class, 'destroy']);

    // Login Activity Logs Routes
    Route::get('login-logs', [LoginLogController::class, 'index']);
    Route::post('login-logs', [LoginLogController::class, 'store']);

    // Computer Specifications Routes
    Route::get('computer-specs', [ComputerSpecController::class, 'index']);
    Route::post('computer-specs', [ComputerSpecController::class, 'store']);
    Route::get('computer-specs/export', [ComputerSpecController::class, 'exportCsv']);
});

Route::fallback(function () {
    return view('app');
});
