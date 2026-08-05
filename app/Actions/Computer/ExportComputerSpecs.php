<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\ProductAssignment;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportComputerSpecs
{
    /**
     * Export all computers and their hardware specs into a CSV file.
     * GET /api/computer-specs/export
     */
    public function handle(): StreamedResponse
    {
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('name')
            ->get();

        $headers = [
            'Content-type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename=computer_specifications.csv',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $columns = [
            'Computer Name',
            'User',
            'Department',
            'IP Address',
            'MAC Address',
            'CPU',
            'GPU',
            'Monitor',
            'RAM Sticks',
            'Storage Drives',
            'Last Updated',
        ];

        $callback = function () use ($computers, $columns) {
            $file = fopen('php://output', 'w');

            // Add BOM for proper UTF-8 Excel compatibility
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($file, $columns);

            foreach ($computers as $computer) {
                $assignments = $computer->productAssignments;

                /** @var ProductAssignment|null $cpu */
                $cpu = $assignments->first(function (ProductAssignment $a): bool {
                    return $a->product !== null && strtolower($a->product->type) === 'cpu';
                });
                /** @var ProductAssignment|null $gpu */
                $gpu = $assignments->first(function (ProductAssignment $a): bool {
                    return $a->product !== null && strtolower($a->product->type) === 'gpu';
                });
                /** @var ProductAssignment|null $monitor */
                $monitor = $assignments->first(function (ProductAssignment $a): bool {
                    return $a->product !== null && strtolower($a->product->type) === 'monitor';
                });
                $ramList = $assignments->filter(function (ProductAssignment $a): bool {
                    return $a->product !== null && strtolower($a->product->type) === 'ram';
                });
                $storage = $assignments->filter(function (ProductAssignment $a): bool {
                    return $a->product !== null && strtolower($a->product->type) === 'storage';
                });

                $employee = $computer->employee;
                $deptModel = $employee?->department;

                fputcsv($file, [
                    $computer->name ?? 'N/A',
                    $employee !== null ? $employee->name : 'N/A',
                    $deptModel !== null ? $deptModel->name : 'N/A',
                    $computer->ip_address ?? 'N/A',
                    $computer->mac_address ?? 'N/A',
                    $cpu !== null && $cpu->product !== null ? $cpu->product->name : 'N/A',
                    $gpu !== null && $gpu->product !== null ? $gpu->product->name : 'N/A',
                    $monitor !== null && $monitor->product !== null ? $monitor->product->name : 'N/A',
                    $ramList->count(),
                    $storage->count(),
                    $computer->updated_at->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
