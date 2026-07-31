<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;

class UpdateComputerSpecs
{
    public function handle(Computer $computer, array $data): Computer
    {
        // Update the computer information
        $computerUpdates = array_filter([
            'name' => $data['computer_name'] ?? $data['name'] ?? null,
            'ip_address' => $data['ip_address'] ?? null,
            'mac_address' => $data['mac_address'] ?? null,
        ], fn ($v) => $v !== null);

        if (! empty($computerUpdates)) {
            $computer->update($computerUpdates);
        }

        // Resolve the employee and department
        $username = trim($data['username'] ?? '');
        $departmentName = trim($data['department'] ?? '');

        if (! empty($username)) {
            $deptId = null;
            if (! empty($departmentName)) {
                $department = Department::firstOrCreate(['name' => $departmentName]);
                $deptId = $department->id;
            }

            $emp = Employee::where('name', $username)->first();
            if (! $emp) {
                $emp = Employee::create(['name' => $username, 'department_id' => $deptId]);
            } elseif ($deptId && $emp->department_id !== $deptId) {
                $emp->update(['department_id' => $deptId]);
            }

            // Assign the employee to the computer
            $computer->update(['employee_id' => $emp->id]);
        }

        // Return the updated computer with related data
        return $computer->fresh()->load('employee.department', 'productAssignments.product');
    }
}
