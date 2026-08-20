<?php

use App\Http\Controllers\ArpController;
use App\Http\Controllers\ComputerController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\FloorPlanController;
use App\Http\Controllers\ProductAssignmentController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\RoutedSubnetController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\UserController;
use App\Models\Computer;
use App\Models\Product;
use App\Models\ProductAssignment;
use Illuminate\Contracts\Queue\Queue;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    // Auth
    Route::post('login', [SessionController::class, 'login']);
    Route::get('user', [SessionController::class, 'user']);
    Route::post('logout', [SessionController::class, 'logout']);

    // Floor Plan Elements
    Route::get('floor-plan-elements', [FloorPlanController::class, 'index']);
    Route::post('floor-plan-elements', [FloorPlanController::class, 'store']);
    Route::put('floor-plan-elements/{floorPlanElement}', [FloorPlanController::class, 'update']);
    Route::delete('floor-plan-elements/{floorPlanElement}', [FloorPlanController::class, 'destroy']);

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
    Route::get('computers/whitelisted', [ComputerController::class, 'whitelisted']);
    Route::post('computers/clear-whitelist', [ComputerController::class, 'clearWhitelist']);
    Route::get('computers/{computer}/assigned-products', [ComputerController::class, 'assignedProducts']);
    Route::get('computers/{computer}', [ComputerController::class, 'show']);
    Route::put('computers/{computer}', [ComputerController::class, 'update']);
    Route::delete('computers/{computer}', [ComputerController::class, 'destroy']);
    Route::post('computers/{computer}/remove-from-whitelist', [ComputerController::class, 'removeFromWhitelist']);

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
    // Scan individual routed subnet
    Route::post('arp/scan', [ArpController::class, 'scan']);
    // Cancel ongoing scan
    Route::post('arp/scan/cancel', [ArpController::class, 'cancel']);

    // Routed Subnets (ARP scanner routed-subnet configuration)
    Route::get('routed-subnets', [RoutedSubnetController::class, 'index']);
    Route::post('routed-subnets', [RoutedSubnetController::class, 'store']);
    Route::put('routed-subnets/{routedSubnet}', [RoutedSubnetController::class, 'update']);
    Route::delete('routed-subnets/{routedSubnet}', [RoutedSubnetController::class, 'destroy']);

    // Routed Subnets (ARP scanner routed-subnet configuration)
    Route::get('routed-subnets', [RoutedSubnetController::class, 'index']);
    Route::post('routed-subnets', [RoutedSubnetController::class, 'store']);
    Route::put('routed-subnets/{routedSubnet}', [RoutedSubnetController::class, 'update']);
    Route::delete('routed-subnets/{routedSubnet}', [RoutedSubnetController::class, 'destroy']);

    // Computer Specs (moved to ComputerController)
    Route::get('computer/specs', [ComputerController::class, 'scanArp']);
    Route::get('computer-specs', [ComputerController::class, 'listSpecs']);
    Route::post('computer-specs', [ComputerController::class, 'storeSpecs']);
    Route::post('computer-specs/remote', [ComputerController::class, 'scanRemote']);
    Route::put('computer-specs/{computer}', [ComputerController::class, 'updateSpec']);
    Route::delete('computer-specs', [ComputerController::class, 'destroySpecs']);
    Route::get('computer-specs/export', [ComputerController::class, 'exportSpecs']);

    // Real-time pending job count. Combines the queue size with the number of
    // computers currently marked as pending in the database so that polling
    // continues while Horizon workers are executing jobs.
    Route::get('jobs/pending', function () {
        try {
            $queueSize = app(Queue::class)->size('default');
        } catch (Throwable) {
            $queueSize = 0;
        }

        $pendingComputers = Computer::where('scan_status', 'pending')->count();
        $totalPending = $queueSize + $pendingComputers;

        return response()->json([
            'pending' => $totalPending,
            'queue_size' => $queueSize,
            'pending_computers' => $pendingComputers,
        ]);
    });

    // Fake data seeding
    Route::get('seed/fake-computers', function () {
        // Adjust these two variables to change how many fake computers are seeded:
        // - $specificIps: exact IPs to create (useful to guarantee test IPs)
        // - $randomCount: number of additional random fake computers to create
        $specificIps = [
            // Only these two are active right now — the rest are commented out.
            '192.168.10.10',
            '192.168.10.11',
            '192.168.150.24',

            // '192.168.150.122',
            // '192.168.150.130',
            // '192.168.150.203',
            // '192.168.150.87',
            // '192.168.150.151',

            // Two clearly offline / fake addresses for manual rescan testing
            // '188.0.113.1',
            // '188.0.113.2',
        ];

        // Reduce this number to create fewer random fake computers
        $randomCount = 0;

        // Create a small pool of reusable products (2 per type = 14 total)
        // so all computers share the same hardware models
        foreach (['CPU', 'BIOS', 'GPU', 'Motherboard', 'Monitor', 'RAM', 'Storage'] as $type) {
            Product::factory()->count(2)->state(['type' => $type])->create();
        }

        // Create computers with the guaranteed specific IPs
        Computer::factory()
            ->withFullInventory()
            ->withSpecificIps($specificIps)
            ->count(count($specificIps))
            ->create();

        // Create a smaller number of additional random computers (adjust $randomCount above)
        if ($randomCount > 0) {
            Computer::factory()->withFullInventory()->count($randomCount)->create();
        }

        return response()->json(['message' => (count($specificIps) + $randomCount).' fake computers created (including 2 offline test IPs)']);
    });

    Route::get('seed/fake-computers/random', function () {
        Computer::factory()
            ->has(
                ProductAssignment::factory()
                    ->count(3)
                    ->state(fn () => ['product_id' => Product::factory()])
            )
            ->count(5)
            ->create();

        return response()->json(['message' => '5 fake computers created with 3 random products each']);
    });
});

Route::fallback(function () {
    return view('app');
});
