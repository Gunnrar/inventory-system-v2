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
        // 1. Create Departments
        $deptNames = [
            'IT',
            'Human Resources',
            'Marketing',
            'Finance',
            'Operations',
            'Logistics',
            'Executive',
            'Sales',
        ];

        $departments = [];
        foreach ($deptNames as $name) {
            $departments[$name] = Department::firstOrCreate(['name' => $name]);
        }

        // 2. Create 50 Employees across departments
        $employeeData = [
            // IT (8)
            ['name' => 'Alex Rivera', 'dept' => 'IT'],
            ['name' => 'Sarah Chen', 'dept' => 'IT'],
            ['name' => 'David Miller', 'dept' => 'IT'],
            ['name' => 'Emily Taylor', 'dept' => 'IT'],
            ['name' => 'James Wilson', 'dept' => 'IT'],
            ['name' => 'Marcus Vance', 'dept' => 'IT'],
            ['name' => 'Elena Rostova', 'dept' => 'IT'],
            ['name' => 'John Doe', 'dept' => 'IT'],

            // HR (6)
            ['name' => 'Maria Santos', 'dept' => 'Human Resources'],
            ['name' => 'Robert Garcia', 'dept' => 'Human Resources'],
            ['name' => 'Jessica Lee', 'dept' => 'Human Resources'],
            ['name' => 'Brian Martinez', 'dept' => 'Human Resources'],
            ['name' => 'Amanda White', 'dept' => 'Human Resources'],
            ['name' => 'Jane Smith', 'dept' => 'Human Resources'],

            // Marketing (6)
            ['name' => 'Daniel Kim', 'dept' => 'Marketing'],
            ['name' => 'Ashley Johnson', 'dept' => 'Marketing'],
            ['name' => 'Chris Brown', 'dept' => 'Marketing'],
            ['name' => 'Jennifer Davis', 'dept' => 'Marketing'],
            ['name' => 'Kevin Thomas', 'dept' => 'Marketing'],
            ['name' => 'Mike Johnson', 'dept' => 'Marketing'],

            // Finance (6)
            ['name' => 'Michael Scott', 'dept' => 'Finance'],
            ['name' => 'Pam Beesly', 'dept' => 'Finance'],
            ['name' => 'Jim Halpert', 'dept' => 'Finance'],
            ['name' => 'Dwight Schrute', 'dept' => 'Finance'],
            ['name' => 'Angela Martin', 'dept' => 'Finance'],
            ['name' => 'Oscar Martinez', 'dept' => 'Finance'],

            // Operations (6)
            ['name' => 'Kevin Malone', 'dept' => 'Operations'],
            ['name' => 'Andy Bernard', 'dept' => 'Operations'],
            ['name' => 'Phyllis Vance', 'dept' => 'Operations'],
            ['name' => 'Stanley Hudson', 'dept' => 'Operations'],
            ['name' => 'Ryan Howard', 'dept' => 'Operations'],
            ['name' => 'Kelly Kapoor', 'dept' => 'Operations'],

            // Logistics (6)
            ['name' => 'Toby Flenderson', 'dept' => 'Logistics'],
            ['name' => 'Creed Bratton', 'dept' => 'Logistics'],
            ['name' => 'Meredith Palmer', 'dept' => 'Logistics'],
            ['name' => 'Darryl Philbin', 'dept' => 'Logistics'],
            ['name' => 'Erin Hannon', 'dept' => 'Logistics'],
            ['name' => 'Gabe Lewis', 'dept' => 'Logistics'],

            // Executive (6)
            ['name' => 'Holly Flax', 'dept' => 'Executive'],
            ['name' => 'Jan Levinson', 'dept' => 'Executive'],
            ['name' => 'Roy Anderson', 'dept' => 'Executive'],
            ['name' => 'Karen Filippelli', 'dept' => 'Executive'],
            ['name' => 'Todd Packer', 'dept' => 'Executive'],
            ['name' => 'David Wallace', 'dept' => 'Executive'],

            // Sales (6)
            ['name' => 'Charles Miner', 'dept' => 'Sales'],
            ['name' => 'Clark Green', 'dept' => 'Sales'],
            ['name' => 'Pete Miller', 'dept' => 'Sales'],
            ['name' => 'Nate Nickerson', 'dept' => 'Sales'],
            ['name' => 'Hank Tate', 'dept' => 'Sales'],
            ['name' => 'Vikram Patel', 'dept' => 'Sales'],
        ];

        $employees = [];
        foreach ($employeeData as $emp) {
            $employees[] = Employee::firstOrCreate(
                ['name' => $emp['name']],
                ['department_id' => $departments[$emp['dept']]->id]
            );
        }

        // 3. Create Hardware Products
        $productsData = [
            // CPUs
            ['name' => 'Intel Core i9-14900K', 'type' => 'cpu'],
            ['name' => 'Intel Core i7-13700K', 'type' => 'cpu'],
            ['name' => 'Intel Core i5-13400', 'type' => 'cpu'],
            ['name' => 'AMD Ryzen 9 7950X', 'type' => 'cpu'],
            ['name' => 'AMD Ryzen 7 7800X3D', 'type' => 'cpu'],
            ['name' => 'AMD Ryzen 5 5600G', 'type' => 'cpu'],
            ['name' => 'AMD Ryzen 3 PRO 4350G', 'type' => 'cpu'],

            // GPUs
            ['name' => 'NVIDIA GeForce RTX 4090', 'type' => 'gpu'],
            ['name' => 'NVIDIA GeForce RTX 4070 Ti', 'type' => 'gpu'],
            ['name' => 'NVIDIA GeForce RTX 3060', 'type' => 'gpu'],
            ['name' => 'AMD Radeon RX 7900 XTX', 'type' => 'gpu'],
            ['name' => 'AMD Radeon Graphics', 'type' => 'gpu'],
            ['name' => 'Intel Arc A770', 'type' => 'gpu'],

            // RAM
            ['name' => 'Corsair Vengeance 32GB DDR5-6000', 'type' => 'ram'],
            ['name' => 'G.SKILL Trident Z5 32GB DDR5', 'type' => 'ram'],
            ['name' => 'Kingston FURY 16GB DDR4-3200', 'type' => 'ram'],
            ['name' => 'SKIHOTAR 8GB DDR4-2666', 'type' => 'ram'],
            ['name' => 'Teamgroup T-Force 16GB DDR4', 'type' => 'ram'],

            // Storage
            ['name' => 'Samsung 990 PRO 2TB NVMe', 'type' => 'storage'],
            ['name' => 'Samsung 980 PRO 1TB NVMe', 'type' => 'storage'],
            ['name' => 'Kingston NV2 1TB SSD', 'type' => 'storage'],
            ['name' => 'Crucial P3 512GB NVMe', 'type' => 'storage'],
            ['name' => 'V-GEN 256GB SSD', 'type' => 'storage'],
            ['name' => 'Seagate Barracuda 2TB HDD', 'type' => 'storage'],

            // Monitors
            ['name' => 'Dell UltraSharp U2723QE 27" 4K', 'type' => 'Monitor'],
            ['name' => 'LG UltraGear 34" Ultrawide', 'type' => 'Monitor'],
            ['name' => 'ASUS TUF Gaming 24" 165Hz', 'type' => 'Monitor'],
            ['name' => 'Samsung Odyssey G7 27"', 'type' => 'Monitor'],
            ['name' => 'ViewSonic 24" FHD', 'type' => 'Monitor'],

            // Peripherals
            ['name' => 'Logitech MX Master 3S Mouse', 'type' => 'Mouse'],
            ['name' => 'Logitech K120 USB Keyboard', 'type' => 'Keyboard'],
            ['name' => 'Keychron K2 Mechanical Keyboard', 'type' => 'Keyboard'],
            ['name' => 'Razer DeathAdder V3', 'type' => 'Mouse'],
            ['name' => 'APC Back-UPS 1100VA', 'type' => 'UPS'],

            // Motherboard & BIOS
            ['name' => 'ASUS ROG STRIX Z790-F', 'type' => 'motherboard'],
            ['name' => 'MSI MAG B650 TOMAHAWK', 'type' => 'motherboard'],
            ['name' => 'BIOSTAR A320MH', 'type' => 'motherboard'],
            ['name' => 'American Megatrends International', 'type' => 'bios'],
        ];

        $products = [];
        foreach ($productsData as $p) {
            $products[$p['name']] = Product::firstOrCreate(
                ['name' => $p['name'], 'type' => $p['type']]
            );
        }

        // Helper list of products grouped by type for random or structured assignment
        $productsByType = [];
        foreach ($products as $p) {
            $productsByType[$p->type][] = $p;
        }

        // 4. Create 50 Computers with distinct MACs and IP Addresses
        $computerPrefixes = [
            'IT' => 'IT-WORKSTATION-',
            'Human Resources' => 'HR-PC-',
            'Marketing' => 'MKT-DESK-',
            'Finance' => 'FIN-PC-',
            'Operations' => 'OPS-STATION-',
            'Logistics' => 'LOG-UNIT-',
            'Executive' => 'EXEC-LAPTOP-',
            'Sales' => 'SALES-WORK-',
        ];

        for ($i = 1; $i <= 50; $i++) {
            $emp = $employees[$i - 1];
            $deptName = $emp->department->name ?? 'IT';
            $prefix = $computerPrefixes[$deptName] ?? 'WS-';
            $compName = $prefix . str_pad($i, 2, '0', STR_PAD_LEFT);

            // Generate structured MAC address and IP address
            $macGroup = dechex(10 + ($i % 15));
            $macSub = dechex(100 + $i);
            $macAddress = sprintf('00:1a:2b:3c:%02x:%02x', $i % 99, $i);
            $subIp = 100 + $i;
            $ipAddress = "192.168." . (($i % 5) + 10) . ".{$subIp}";

            $computer = Computer::firstOrCreate(
                ['mac_address' => $macAddress],
                [
                    'name' => $compName,
                    'ip_address' => $ipAddress,
                    'employee_id' => $emp->id,
                ]
            );

            // 5. Assign hardware products to each computer
            // Assign CPU
            $cpuList = $productsByType['cpu'] ?? [];
            $cpu = $cpuList[$i % count($cpuList)];
            ProductAssignment::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $cpu->id,
                'serial_number' => 'CPU-' . strtoupper(substr(md5($computer->id . '-cpu'), 0, 8)),
            ]);

            // Assign GPU
            $gpuList = $productsByType['gpu'] ?? [];
            $gpu = $gpuList[$i % count($gpuList)];
            ProductAssignment::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $gpu->id,
                'serial_number' => 'GPU-' . strtoupper(substr(md5($computer->id . '-gpu'), 0, 8)),
            ]);

            // Assign RAM (1 or 2 sticks)
            $ramList = $productsByType['ram'] ?? [];
            $ram = $ramList[$i % count($ramList)];
            ProductAssignment::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $ram->id,
                'serial_number' => 'RAM1-' . strtoupper(substr(md5($computer->id . '-ram1'), 0, 8)),
            ]);
            if ($i % 2 === 0) {
                ProductAssignment::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $ram->id,
                    'serial_number' => 'RAM2-' . strtoupper(substr(md5($computer->id . '-ram2'), 0, 8)),
                ]);
            }

            // Assign Storage
            $storageList = $productsByType['storage'] ?? [];
            $storage = $storageList[$i % count($storageList)];
            ProductAssignment::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $storage->id,
                'serial_number' => 'SSD-' . strtoupper(substr(md5($computer->id . '-ssd'), 0, 12)),
            ]);

            // Assign Monitor
            $monitorList = $productsByType['Monitor'] ?? [];
            $monitor = $monitorList[$i % count($monitorList)];
            ProductAssignment::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $monitor->id,
                'serial_number' => 'MON-' . strtoupper(substr(md5($computer->id . '-mon'), 0, 10)),
            ]);

            // Assign Keyboard & Mouse for odd numbers
            if ($i % 2 === 1) {
                $kbList = $productsByType['Keyboard'] ?? [];
                $kb = $kbList[$i % count($kbList)];
                ProductAssignment::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $kb->id,
                    'serial_number' => 'KB-' . strtoupper(substr(md5($computer->id . '-kb'), 0, 8)),
                ]);
            }
        }
    }
}
