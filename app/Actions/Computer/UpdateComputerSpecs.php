<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\FloorPlanElement;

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

            // Enforce 1 computer per employee:
            // Find any other computers previously assigned to this employee
            $otherComps = Computer::where('employee_id', $emp->id)
                ->where('id', '!=', $computer->id)
                ->get();
            foreach ($otherComps as $otherComp) {
                $otherComp->update(['employee_id' => null]);
                // Workstations holding the other computer KEEP the computer, but clear this employee
                FloorPlanElement::where('computer_id', $otherComp->id)
                    ->where('employee_id', $emp->id)
                    ->update(['employee_id' => null]);
            }

            // Assign the employee to this computer
            $computer->update(['employee_id' => $emp->id]);

            // Sync floor plan element:
            // 1) Any floor plan element with this computer gets this employee
            FloorPlanElement::where('computer_id', $computer->id)
                ->update(['employee_id' => $emp->id]);

            // 2) If this employee was on any other workstation on the floor plan, unassign employee from it (the workstation keeps its computer!)
            FloorPlanElement::where('employee_id', $emp->id)
                ->where('computer_id', '!=', $computer->id)
                ->update(['employee_id' => null]);
        }

        // Return the updated computer with related data
        return $computer->fresh()->load('employee.department', 'productAssignments.product');
    }
}
