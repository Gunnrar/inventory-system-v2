<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\ProductAssignment;
use App\Services\ComputerSpecParserService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;

class ListComputerSpecs
{
    public function __construct(
        private ComputerSpecParserService $parser,
    ) {}

    public function handle(): JsonResponse
    {
        /** @var Collection<int, Computer> $computers */
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('updated_at', 'desc')
            ->get();

        $mapped = $computers->map(function (Computer $computer): array {
            $assignments = $computer->productAssignments;

            // Flatten product assignments into spec-like fields
            /** @var ProductAssignment|null $cpu */
            $cpu = $assignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && strtolower($a->product->type) === 'cpu';
            });

            // GPU — Windows/WMI reports every Win32_VideoController, usually
            // listing the on-board chip (Intel HD/UHD Graphics, AMD Radeon
            // "Graphics") before the discrete card. Prefer the first non
            // on-board GPU assignment so the dashboard reflects the main GPU,
            // falling back to the first GPU when a machine only has integrated
            // or virtual graphics.
            /** @var Collection<int, ProductAssignment> $gpuAssignments */
            $gpuAssignments = $assignments->filter(function (ProductAssignment $a): bool {
                return $a->product !== null && strtolower($a->product->type) === 'gpu';
            });

            /** @var ProductAssignment|null $gpu */
            $gpu = $gpuAssignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && ! $this->parser->isOnBoardGpu((string) $a->product->name);
            }) ?? $gpuAssignments->first();

            $ramList = $assignments->filter(function (ProductAssignment $a): bool {
                return $a->product !== null && strtolower($a->product->type) === 'ram';
            });
            $storage = $assignments->filter(function (ProductAssignment $a): bool {
                return $a->product !== null && strtolower($a->product->type) === 'storage';
            });
            /** @var ProductAssignment|null $motherboard */
            $motherboard = $assignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && strtolower($a->product->type) === 'motherboard';
            });
            // /** @var ProductAssignment|null $os */
            // $os = $assignments->first(function (ProductAssignment $a): bool {
            //     return $a->product !== null && in_array(strtolower($a->product->type), ['os', 'operatingsystem'], true);
            // });
            /** @var ProductAssignment|null $monitor */
            $monitor = $assignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && strtolower($a->product->type) === 'monitor';
            });

            /** @var Employee|null $emp */
            $emp = $computer->employee;
            /** @var Department|null $dept */
            $dept = $emp !== null ? $emp->department : null;

            return [
                'id' => $computer->id,
                'computer_name' => $computer->name,
                'ip_address' => $computer->ip_address,
                'mac_address' => $computer->mac_address,
                'employee_id' => $computer->employee_id,
                'employee_name' => $emp?->name,
                'employee_department' => $dept?->name,
                'department' => $dept?->name,
                'username' => $emp?->name,
                'cpu_name' => $cpu?->product?->name,
                'motherboard_name' => $motherboard?->product?->name,
                'gpu_name' => $gpu?->product?->name,
                'ram_name' => $ramList->map(fn (ProductAssignment $a) => $a->product?->name)->filter()->implode(', '),
                'ram_capacity' => $ramList->count(),
                'storage_name' => $storage->map(fn (ProductAssignment $a) => $a->product?->name)->filter()->implode(', '),
                'storage_capacity' => $storage->count(),
                // 'os_name' => $os?->product?->name,
                'monitor_name' => $monitor?->product?->name,
                'scan_status' => $computer->scan_status,
                'updated_at' => $computer->updated_at,
                'created_at' => $computer->created_at,
                'product_assignments' => $assignments->values(),
            ];
        });

        return response()->json($mapped->values());
    }
}
