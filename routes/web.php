<?php

use App\Http\Controllers\ArpController;
use App\Http\Controllers\ComputerController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\ProductAssignmentController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    // Auth
    Route::post('login', [SessionController::class, 'login']);
    Route::get('user', [SessionController::class, 'user']);
    Route::post('logout', [SessionController::class, 'logout']);

    // Departments
    Route::get('departments', [DepartmentController::class, 'index']);
    Route::post('departments', [DepartmentController::class, 'store']);
    Route::put('departments/{department}', [DepartmentController::class, 'update']);
    Route::delete('departments/{department}', [DepartmentController::class, 'destroy']);

    // Employees
    Route::get('employees', [EmployeeController::class, 'index']);
    Route::post('employees', [EmployeeController::class, 'store']);
    Route::put('employees/{employee}', [EmployeeController::class, 'update']);
    Route::delete('employees/{employee}', [EmployeeController::class, 'destroy']);

    // Users
    Route::get('users', [UserController::class, 'index']);
    Route::post('users', [UserController::class, 'store']);
    Route::get('users/{user}', [UserController::class, 'show']);
    Route::put('users/{user}', [UserController::class, 'update']);
    Route::delete('users/{user}', [UserController::class, 'destroy']);

    // Computers
    Route::get('computers', [ComputerController::class, 'index']);
    Route::post('computers', [ComputerController::class, 'store']);
    Route::get('computers/{computer}/assigned-products', [ComputerController::class, 'assignedProducts']);
    Route::get('computers/{computer}', [ComputerController::class, 'show']);
    Route::put('computers/{computer}', [ComputerController::class, 'update']);
    Route::delete('computers/{computer}', [ComputerController::class, 'destroy']);

    // Products
    Route::get('products', [ProductController::class, 'index']);
    Route::post('products', [ProductController::class, 'store']);
    Route::get('products/{product}', [ProductController::class, 'show']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);

    // Product Assignments
    Route::post('product-assignments', [ProductAssignmentController::class, 'store']);
    Route::put('product-assignments/{productAssignment}', [ProductAssignmentController::class, 'update']);
    Route::delete('product-assignments/{productAssignment}', [ProductAssignmentController::class, 'destroy']);

    // ARP Scanner
    Route::get('arp', [ArpController::class, 'index']);

    // Computer Specs (moved to ComputerController)
    Route::get('computer/specs', [ComputerController::class, 'scanArp']);
    Route::get('computer-specs', [ComputerController::class, 'listSpecs']);
    Route::post('computer-specs', [ComputerController::class, 'storeSpecs']);
    Route::post('computer-specs/remote', [ComputerController::class, 'scanRemote']);
    Route::put('computer-specs/{computer}', [ComputerController::class, 'updateSpec']);
    Route::delete('computer-specs', [ComputerController::class, 'destroySpecs']);
    Route::get('computer-specs/export', [ComputerController::class, 'exportSpecs']);

    // Lightweight poll endpoint — returns pending scan job count so the frontend can silently refresh after each job finishes
    Route::get('jobs/pending', fn () => response()->json(['pending' => DB::table('jobs')->where('queue', 'default')->count()]));
});

Route::fallback(function () {
    return view('app');
});
