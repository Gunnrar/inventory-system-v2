<?php

namespace Database\Seeders;

use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Product;
use App\Models\ProductAssignment;
use Illuminate\Database\Seeder;

class ComputerInventorySeeder extends Seeder
{
    public function run(): void
    {
        // 1. Create Departments (Human Resources, IT, Marketing)
        $hrDept = Department::firstOrCreate(['name' => 'Human Resources']);
        $itDept = Department::firstOrCreate(['name' => 'IT']);
        $mktDept = Department::firstOrCreate(['name' => 'Marketing']);

        // 2. Create Employees
        $emp1 = Employee::firstOrCreate(['name' => 'John Doe'], ['department_id' => $itDept->id]);
        $emp2 = Employee::firstOrCreate(['name' => 'Jane Smith'], ['department_id' => $hrDept->id]);
        $emp3 = Employee::firstOrCreate(['name' => 'Mike Johnson'], ['department_id' => $mktDept->id]);

        // 3. Create Hardware Products
        $cpu1 = Product::firstOrCreate(['name' => 'AMD Ryzen 3 PRO 4350G', 'type' => 'cpu']);
        $cpu2 = Product::firstOrCreate(['name' => 'Intel Core i9-14900K', 'type' => 'cpu']);
        $bios1 = Product::firstOrCreate(['name' => 'American Megatrends International', 'type' => 'bios']);
        $motherboard1 = Product::firstOrCreate(['name' => 'BIOSTAR A320MH', 'type' => 'motherboard']);
        $ram1 = Product::firstOrCreate(['name' => 'SKIHOTAR-8GB-2666', 'type' => 'ram']);
        $ram2 = Product::firstOrCreate(['name' => 'Corsair Vengeance 16GB DDR5', 'type' => 'ram']);
        $storage1 = Product::firstOrCreate(['name' => 'V-GEN 256GB SSD', 'type' => 'storage']);
        $storage2 = Product::firstOrCreate(['name' => 'Samsung 980 PRO 1TB NVMe', 'type' => 'storage']);
        $gpu1 = Product::firstOrCreate(['name' => 'AMD Radeon Graphics', 'type' => 'gpu']);
        $gpu2 = Product::firstOrCreate(['name' => 'NVIDIA GeForce RTX 4090', 'type' => 'gpu']);

        // 4. Create Computers linked to Employees
        $comp1 = Computer::firstOrCreate(
            ['mac_address' => 'f4:b5:20:50:93:ac'],
            [
                'name' => 'PROGRAMMER-OJT1',
                'ip_address' => '192.168.150.151',
                'employee_id' => $emp1->id,
            ]
        );

        $comp2 = Computer::firstOrCreate(
            ['mac_address' => '11:22:33:44:55:66'],
            [
                'name' => 'IT-WORKSTATION-01',
                'ip_address' => '192.168.150.150',
                'employee_id' => $emp2->id,
            ]
        );

        $comp3 = Computer::firstOrCreate(
            ['mac_address' => 'aa:bb:cc:dd:ee:ff'],
            [
                'name' => 'HR-WORKSTATION-01',
                'ip_address' => '192.168.150.152',
                'employee_id' => $emp3->id,
            ]
        );

        // 5. Create Product Assignments using model relationships
        $assignments = [
            // Computer 1 (PROGRAMMER-OJT1)
            ['computer_id' => $comp1->id, 'product_id' => $cpu1->id, 'serial_number' => null],
            ['computer_id' => $comp1->id, 'product_id' => $bios1->id, 'serial_number' => null],
            ['computer_id' => $comp1->id, 'product_id' => $motherboard1->id, 'serial_number' => 'BIO-992381'],
            ['computer_id' => $comp1->id, 'product_id' => $ram1->id, 'serial_number' => '0A0000FB'],
            ['computer_id' => $comp1->id, 'product_id' => $ram1->id, 'serial_number' => '11004B8F'],
            ['computer_id' => $comp1->id, 'product_id' => $storage1->id, 'serial_number' => 'VGAR2022030800024913'],
            ['computer_id' => $comp1->id, 'product_id' => $gpu1->id, 'serial_number' => null],

            // Computer 2 (IT-WORKSTATION-01)
            ['computer_id' => $comp2->id, 'product_id' => $cpu2->id, 'serial_number' => null],
            ['computer_id' => $comp2->id, 'product_id' => $ram2->id, 'serial_number' => 'COR-88124A'],
            ['computer_id' => $comp2->id, 'product_id' => $storage2->id, 'serial_number' => 'SAM-991203X'],
            ['computer_id' => $comp2->id, 'product_id' => $gpu2->id, 'serial_number' => 'NV-4090-001'],

            // Computer 3 (HR-WORKSTATION-01)
            ['computer_id' => $comp3->id, 'product_id' => $cpu1->id, 'serial_number' => null],
            ['computer_id' => $comp3->id, 'product_id' => $ram1->id, 'serial_number' => '0A0000FC'],
            ['computer_id' => $comp3->id, 'product_id' => $storage1->id, 'serial_number' => 'VGAR2022030800024914'],
        ];

        foreach ($assignments as $assignment) {
            ProductAssignment::firstOrCreate(
                [
                    'computer_id' => $assignment['computer_id'],
                    'product_id' => $assignment['product_id'],
                    'serial_number' => $assignment['serial_number'],
                ]
            );
        }
    }
}
