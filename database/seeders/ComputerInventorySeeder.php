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
        // 1. Create 7 Departments
        $deptNames = [
            'IT',
            'Human Resources',
            'Marketing',
            'Finance & Accounting',
            'Engineering & Development',
            'Operations & Logistics',
            'Executive & Legal',
        ];

        $departments = [];
        foreach ($deptNames as $name) {
            $departments[$name] = Department::firstOrCreate(['name' => $name]);
        }

        // 2. Create Employees across Departments
        $employeeData = [
            // IT
            ['name' => 'John Doe', 'dept' => 'IT'],
            ['name' => 'Alex Mercer', 'dept' => 'IT'],
            ['name' => 'Samantha Reed', 'dept' => 'IT'],
            ['name' => 'David Vance', 'dept' => 'IT'],
            ['name' => 'Marcus Holloway', 'dept' => 'IT'],
            ['name' => 'Clara Lille', 'dept' => 'IT'],
            ['name' => 'Raymond Pearce', 'dept' => 'IT'],

            // Human Resources
            ['name' => 'Jane Smith', 'dept' => 'Human Resources'],
            ['name' => 'Emily Watson', 'dept' => 'Human Resources'],
            ['name' => 'Jessica Alba', 'dept' => 'Human Resources'],
            ['name' => 'Robert Ford', 'dept' => 'Human Resources'],
            ['name' => 'Charlotte Hale', 'dept' => 'Human Resources'],
            ['name' => 'Bernard Lowe', 'dept' => 'Human Resources'],

            // Marketing
            ['name' => 'Mike Johnson', 'dept' => 'Marketing'],
            ['name' => 'Sarah Connor', 'dept' => 'Marketing'],
            ['name' => 'Peter Parker', 'dept' => 'Marketing'],
            ['name' => 'Gwen Stacy', 'dept' => 'Marketing'],
            ['name' => 'Miles Morales', 'dept' => 'Marketing'],
            ['name' => 'Mary Jane', 'dept' => 'Marketing'],
            ['name' => 'Harry Osborn', 'dept' => 'Marketing'],

            // Finance & Accounting
            ['name' => 'Gordon Gekko', 'dept' => 'Finance & Accounting'],
            ['name' => 'Jordan Belfort', 'dept' => 'Finance & Accounting'],
            ['name' => 'Naomi Lapaglia', 'dept' => 'Finance & Accounting'],
            ['name' => 'Donnie Azoff', 'dept' => 'Finance & Accounting'],
            ['name' => 'Mark Hanna', 'dept' => 'Finance & Accounting'],
            ['name' => 'Patrick Bateman', 'dept' => 'Finance & Accounting'],
            ['name' => 'Evelyn Williams', 'dept' => 'Finance & Accounting'],

            // Engineering & Development
            ['name' => 'Elliot Alderson', 'dept' => 'Engineering & Development'],
            ['name' => 'Angela Moss', 'dept' => 'Engineering & Development'],
            ['name' => 'Tyrell Wellick', 'dept' => 'Engineering & Development'],
            ['name' => 'Darlene Alderson', 'dept' => 'Engineering & Development'],
            ['name' => 'Gideon Goddard', 'dept' => 'Engineering & Development'],
            ['name' => 'Dominique DiPierro', 'dept' => 'Engineering & Development'],
            ['name' => 'Whiterose', 'dept' => 'Engineering & Development'],
            ['name' => 'Phillip Price', 'dept' => 'Engineering & Development'],

            // Operations & Logistics
            ['name' => 'Walter White', 'dept' => 'Operations & Logistics'],
            ['name' => 'Jesse Pinkman', 'dept' => 'Operations & Logistics'],
            ['name' => 'Gustavo Fring', 'dept' => 'Operations & Logistics'],
            ['name' => 'Mike Ehrmantraut', 'dept' => 'Operations & Logistics'],
            ['name' => 'Saul Goodman', 'dept' => 'Operations & Logistics'],
            ['name' => 'Kim Wexler', 'dept' => 'Operations & Logistics'],
            ['name' => 'Nacho Varga', 'dept' => 'Operations & Logistics'],

            // Executive & Legal
            ['name' => 'Harvey Specter', 'dept' => 'Executive & Legal'],
            ['name' => 'Mike Ross', 'dept' => 'Executive & Legal'],
            ['name' => 'Rachel Zane', 'dept' => 'Executive & Legal'],
            ['name' => 'Louis Litt', 'dept' => 'Executive & Legal'],
            ['name' => 'Donna Paulsen', 'dept' => 'Executive & Legal'],
            ['name' => 'Jessica Pearson', 'dept' => 'Executive & Legal'],
            ['name' => 'Katrina Bennett', 'dept' => 'Executive & Legal'],
            ['name' => 'Alex Williams', 'dept' => 'Executive & Legal'],
        ];

        $employees = [];
        foreach ($employeeData as $emp) {
            $employees[] = Employee::firstOrCreate(
                ['name' => $emp['name']],
                ['department_id' => $departments[$emp['dept']]->id]
            );
        }

        // 3. Hardware Catalog Products (Core Types: CPU, Motherboard, RAM, Storage, GPU, Monitor, BIOS)
        $cpus = [
            Product::firstOrCreate(['name' => 'Intel Core i9-14900K', 'type' => 'CPU']),
            Product::firstOrCreate(['name' => 'Intel Core i7-13700K', 'type' => 'CPU']),
            Product::firstOrCreate(['name' => 'Intel Core i5-12400', 'type' => 'CPU']),
            Product::firstOrCreate(['name' => 'AMD Ryzen 9 7950X', 'type' => 'CPU']),
            Product::firstOrCreate(['name' => 'AMD Ryzen 7 7800X3D', 'type' => 'CPU']),
            Product::firstOrCreate(['name' => 'AMD Ryzen 5 5600G', 'type' => 'CPU']),
            Product::firstOrCreate(['name' => 'AMD Ryzen 3 PRO 4350G', 'type' => 'CPU']),
        ];

        $motherboards = [
            Product::firstOrCreate(['name' => 'ASUS ROG Strix Z790-F Gaming', 'type' => 'Motherboard']),
            Product::firstOrCreate(['name' => 'MSI MAG B650 Tomahawk WiFi', 'type' => 'Motherboard']),
            Product::firstOrCreate(['name' => 'GIGABYTE B760M DS3H DDR4', 'type' => 'Motherboard']),
            Product::firstOrCreate(['name' => 'BIOSTAR A320MH', 'type' => 'Motherboard']),
            Product::firstOrCreate(['name' => 'ASRock B550M Pro4', 'type' => 'Motherboard']),
        ];

        $rams = [
            Product::firstOrCreate(['name' => 'Corsair Vengeance 32GB DDR5 5600MHz', 'type' => 'RAM']),
            Product::firstOrCreate(['name' => 'Kingston Fury 16GB DDR5 5200MHz', 'type' => 'RAM']),
            Product::firstOrCreate(['name' => 'G.SKILL Ripjaws 16GB DDR4 3200MHz', 'type' => 'RAM']),
            Product::firstOrCreate(['name' => 'SKIHOTAR 8GB DDR4 2666MHz', 'type' => 'RAM']),
        ];

        $storages = [
            Product::firstOrCreate(['name' => 'Samsung 980 PRO 1TB NVMe M.2 SSD', 'type' => 'Storage']),
            Product::firstOrCreate(['name' => 'Kingston NV2 500GB PCIe 4.0 SSD', 'type' => 'Storage']),
            Product::firstOrCreate(['name' => 'Crucial MX500 1TB SATA 2.5 SSD', 'type' => 'Storage']),
            Product::firstOrCreate(['name' => 'Seagate BarraCuda 2TB 7200RPM HDD', 'type' => 'Storage']),
            Product::firstOrCreate(['name' => 'V-GEN 256GB SSD', 'type' => 'Storage']),
        ];

        $gpus = [
            Product::firstOrCreate(['name' => 'NVIDIA GeForce RTX 4090 24GB', 'type' => 'GPU']),
            Product::firstOrCreate(['name' => 'NVIDIA GeForce RTX 4070 Ti 12GB', 'type' => 'GPU']),
            Product::firstOrCreate(['name' => 'NVIDIA GeForce RTX 3060 12GB', 'type' => 'GPU']),
            Product::firstOrCreate(['name' => 'AMD Radeon RX 7800 XT 16GB', 'type' => 'GPU']),
            Product::firstOrCreate(['name' => 'AMD Radeon Graphics (Integrated)', 'type' => 'GPU']),
            Product::firstOrCreate(['name' => 'Intel UHD Graphics 770', 'type' => 'GPU']),
        ];

        $monitors = [
            Product::firstOrCreate(['name' => 'Dell UltraSharp 27 4K (U2723QE)', 'type' => 'Monitor']),
            Product::firstOrCreate(['name' => 'LG UltraGear 27 Gaming 144Hz', 'type' => 'Monitor']),
            Product::firstOrCreate(['name' => 'ASUS ProArt 24 Professional', 'type' => 'Monitor']),
            Product::firstOrCreate(['name' => 'HP EliteDisplay E243 24-inch', 'type' => 'Monitor']),
            Product::firstOrCreate(['name' => 'Lenovo ThinkVision 23.8 LED', 'type' => 'Monitor']),
        ];

        // 4. Generate 50 Workstations with Complete Product Assignments
        $prefixList = ['WORKSTATION', 'DESKTOP', 'DEV-PC', 'ADMIN-PC', 'TERMINAL', 'NODE'];

        for ($i = 1; $i <= 50; $i++) {
            $emp = $employees[($i - 1) % count($employees)];
            $deptNameUpper = strtoupper(str_replace(' ', '', substr($emp->department->name, 0, 3)));
            $compName = sprintf('%s-%s-%02d', $deptNameUpper, $prefixList[$i % count($prefixList)], $i);

            // Generate realistic unique MAC address & IP address
            $mac = sprintf('00:1a:2b:%02x:%02x:%02x', rand(0, 255), rand(0, 255), $i);
            $ip = sprintf('192.168.150.%d', 10 + $i);

            $computer = Computer::firstOrCreate(
                ['mac_address' => strtolower($mac)],
                [
                    'name' => $compName,
                    'ip_address' => $ip,
                    'employee_id' => $emp->id,
                ]
            );

            // Select 1 product from each core type for complete specs
            $selectedCpu = $cpus[$i % count($cpus)];
            $selectedMb = $motherboards[$i % count($motherboards)];
            $selectedGpu = $gpus[$i % count($gpus)];
            $selectedMonitor = $monitors[$i % count($monitors)];

            // Create assignments for base components
            $baseAssignments = [
                ['product' => $selectedCpu, 'sn' => null],
                ['product' => $selectedMb, 'sn' => sprintf('MB-%04d-%X', $i, rand(1000, 9999))],
                ['product' => $selectedGpu, 'sn' => sprintf('GPU-%04d-%X', $i, rand(1000, 9999))],
                ['product' => $selectedMonitor, 'sn' => sprintf('MON-%04d-%X', $i, rand(1000, 9999))],
            ];

            foreach ($baseAssignments as $ba) {
                ProductAssignment::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $ba['product']->id,
                ], [
                    'serial_number' => $ba['sn'],
                ]);
            }

            // Assign 1 to 4 RAM sticks
            $ramCount = rand(1, 4);
            $selectedRam = $rams[$i % count($rams)];
            for ($r = 1; $r <= $ramCount; $r++) {
                ProductAssignment::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $selectedRam->id,
                    'serial_number' => sprintf('RAM-%04d-%X%d', $i, rand(1000, 9999), $r),
                ]);
            }

            // Assign 1 to 3 Storage drives
            $storageCount = rand(1, 3);
            for ($s = 0; $s < $storageCount; $s++) {
                $selectedStorage = $storages[($i + $s) % count($storages)];
                ProductAssignment::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $selectedStorage->id,
                    'serial_number' => sprintf('SSD-%04d-%X%d', $i, rand(1000, 9999), $s),
                ]);
            }
        }
    }
}
