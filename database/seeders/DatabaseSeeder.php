<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\LoginLog;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory()->create([
        //     'name' => 'Admin User',
        //     'email' => 'test@example.com',
        // ]);

        $this->call(UserSeeder::class);

        // Seed Computer Parts (Inventory)
        $parts = [
            [
                'name' => 'Intel Core i9-14900K',
                'sku' => 'CPU-INT-14900K',
                'specs' => '24 Cores, 32 Threads, 3.2 GHz Base',
                'description' => 'Flagship Intel 14th gen Raptor Lake refresh processor.',
                'price' => 549.99,
                'quantity' => 15,
                'low_stock_threshold' => 3,
                'category' => 'CPU',
            ],
            [
                'name' => 'AMD Ryzen 7 7800X3D',
                'sku' => 'CPU-AMD-7800X3D',
                'specs' => '8 Cores, 16 Threads, 4.2 GHz Base, 3D V-Cache',
                'description' => 'Best in class gaming and developer AM5 processor.',
                'price' => 389.00,
                'quantity' => 8,
                'low_stock_threshold' => 3,
                'category' => 'CPU',
            ],
            [
                'name' => 'NVIDIA RTX 4090 Founders Edition',
                'sku' => 'GPU-NV-RTX4090',
                'specs' => '24GB GDDR6X, Ada Lovelace, 384-bit bus',
                'description' => 'Extreme performance graphics card for deep learning and 3D modeling.',
                'price' => 1599.99,
                'quantity' => 2,
                'low_stock_threshold' => 3,
                'category' => 'GPU',
            ],
            [
                'name' => 'AMD Radeon RX 7900 XTX',
                'sku' => 'GPU-AMD-7900XTX',
                'specs' => '24GB GDDR6, RDNA 3, 384-bit bus',
                'description' => 'High-end AMD graphics card with chiplet design.',
                'price' => 959.00,
                'quantity' => 5,
                'low_stock_threshold' => 2,
                'category' => 'GPU',
            ],
            [
                'name' => 'Corsair Vengeance DDR5 32GB',
                'sku' => 'RAM-COR-DDR5-32G',
                'specs' => '2x16GB Kit, 6000 MHz, CL30, XMP 3.0',
                'description' => 'High performance DDR5 memory for modern chipsets.',
                'price' => 119.99,
                'quantity' => 25,
                'low_stock_threshold' => 5,
                'category' => 'RAM',
            ],
            [
                'name' => 'G.Skill Trident Z5 64GB',
                'sku' => 'RAM-GSK-DDR5-64G',
                'specs' => '2x32GB Kit, 6400 MHz, CL32, EXPO',
                'description' => 'Extreme speed DDR5 kit optimized for AMD Ryzen.',
                'price' => 219.99,
                'quantity' => 10,
                'low_stock_threshold' => 3,
                'category' => 'RAM',
            ],
            [
                'name' => 'Samsung 990 Pro 2TB SSD',
                'sku' => 'SSD-SAM-990P-2T',
                'specs' => 'PCIe 4.0 NVMe, Read: 7450 MB/s, Write: 6900 MB/s',
                'description' => 'Premium high-speed solid state drive with heatspreader.',
                'price' => 169.99,
                'quantity' => 30,
                'low_stock_threshold' => 5,
                'category' => 'Storage',
            ],
            [
                'name' => 'Crucial T700 1TB SSD',
                'sku' => 'SSD-CRU-T700-1T',
                'specs' => 'PCIe 5.0 NVMe, Read: 11700 MB/s, Write: 9500 MB/s',
                'description' => 'Next-gen PCIe Gen 5 ultra-fast NVMe storage.',
                'price' => 149.00,
                'quantity' => 4,
                'low_stock_threshold' => 5,
                'category' => 'Storage',
            ],
        ];

        foreach ($parts as $partData) {
            $product = Product::create($partData);

            if ($product->quantity > 0) {
                StockMovement::create([
                    'product_id' => $product->id,
                    'type' => 'in',
                    'quantity' => $product->quantity,
                    'note' => 'Initial hardware inventory load',
                ]);
            }
        }

        // Seed Employees
        // $employees = [
        //     [
        //         'name' => 'Alex Mercer',
        //         'email' => 'alex.mercer@ga.com',
        //         'department' => 'Engineering',
        //         'assigned_cpu' => 'AMD Ryzen 7 7800X3D',
        //         'assigned_ram' => 'Corsair Vengeance DDR5 32GB',
        //         'assigned_gpu' => 'NVIDIA RTX 4090 Founders Edition',
        //         'assigned_storage' => 'Samsung 990 Pro 2TB SSD',
        //     ],
        //     [
        //         'name' => 'Sarah Connor',
        //         'email' => 'sarah.connor@ga.com',
        //         'department' => 'Security',
        //         'assigned_cpu' => 'Intel Core i9-14900K',
        //         'assigned_ram' => 'G.Skill Trident Z5 64GB',
        //         'assigned_gpu' => 'AMD Radeon RX 7900 XTX',
        //         'assigned_storage' => 'Crucial T700 1TB SSD',
        //     ],
        //     [
        //         'name' => 'Miles Dyson',
        //         'email' => 'miles.dyson@ga.com',
        //         'department' => 'Research',
        //         'assigned_cpu' => 'AMD Ryzen 7 7800X3D',
        //         'assigned_ram' => 'Corsair Vengeance DDR5 32GB',
        //         'assigned_gpu' => 'Integrated Graphics',
        //         'assigned_storage' => 'Samsung 990 Pro 2TB SSD',
        //     ],
        //     [
        //         'name' => 'Ellen Ripley',
        //         'email' => 'ellen.ripley@ga.com',
        //         'department' => 'Operations',
        //         'assigned_cpu' => 'Intel Core i9-14900K',
        //         'assigned_ram' => 'Corsair Vengeance DDR5 32GB',
        //         'assigned_gpu' => 'NVIDIA RTX 4090 Founders Edition',
        //         'assigned_storage' => 'Crucial T700 1TB SSD',
        //     ],
        // ];

        // $empModels = [];
        // foreach ($employees as $empData) {
        //     $empModels[] = Employee::create($empData);
        // }

        // Seed Login Logs (Activity Logs)
        // $activities = [
        //     [
        //         'employee' => $empModels[0], // Alex
        //         'action' => 'Login',
        //         'hours_offset' => -4,
        //     ],
        //     [
        //         'employee' => $empModels[1], // Sarah
        //         'action' => 'Login',
        //         'hours_offset' => -3,
        //     ],
        //     [
        //         'employee' => $empModels[2], // Miles
        //         'action' => 'Login',
        //         'hours_offset' => -2,
        //     ],
        //     [
        //         'employee' => $empModels[0], // Alex
        //         'action' => 'Logout',
        //         'hours_offset' => -1,
        //     ],
        //     [
        //         'employee' => $empModels[3], // Ellen
        //         'action' => 'Login',
        //         'hours_offset' => 0,
        //     ],
        // ];

        // foreach ($activities as $act) {
        //     $time = now()->addHours($act['hours_offset']);
        //     LoginLog::create([
        //         'employee_id' => $act['employee']->id,
        //         'employee_name' => $act['employee']->name,
        //         'action' => $act['action'],
        //         'specs_cpu' => $act['employee']->assigned_cpu,
        //         'specs_ram' => $act['employee']->assigned_ram,
        //         'specs_gpu' => $act['employee']->assigned_gpu,
        //         'specs_storage' => $act['employee']->assigned_storage,
        //         'created_at' => $time,
        //         'updated_at' => $time,
        //     ]);
        // }
    }
}
