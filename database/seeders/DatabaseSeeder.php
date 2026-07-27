<?php

namespace Database\Seeders;

use App\Models\Computer;
use App\Models\ComputerSpec;
use App\Models\Department;
use App\Models\Employee;
use App\Models\MemoryCard;
use App\Models\Product;
use App\Models\Storage;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin User
        User::firstOrCreate(
            ['username' => 'admin'],
            [
                'name' => 'Administrator',
                'email' => 'admin@ga.com',
                'password' => bcrypt('password'),
            ]
        );

        // Departments
        $it = Department::create(['name' => 'IT']);
        $hr = Department::create(['name' => 'HR']);
        $marketing = Department::create(['name' => 'Marketing']);

        // Employees
        $emp1 = Employee::create(['name' => 'Alex Mercer', 'department_id' => $it->id]);
        $emp2 = Employee::create(['name' => 'Sarah Connor', 'department_id' => $hr->id]);
        $emp3 = Employee::create(['name' => 'Miles Dyson', 'department_id' => $marketing->id]);

        // Hardware Products (amount = integer quantity)
        $cpu1 = Product::create(['name' => 'Intel Core i9-14900K', 'amount' => 15]);
        $cpu2 = Product::create(['name' => 'AMD Ryzen 7 7800X3D', 'amount' => 8]);

        $mb1 = Product::create(['name' => 'ASUS ROG MAXIMUS Z790 HERO', 'amount' => 10]);
        $mb2 = Product::create(['name' => 'MSI MAG B650 TOMAHAWK WIFI', 'amount' => 12]);

        $bios1 = Product::create(['name' => 'American Megatrends Inc. v2.10', 'amount' => 1]);
        $bios2 = Product::create(['name' => 'UEFI BIOS v1.40', 'amount' => 1]);

        $gpu1 = Product::create(['name' => 'NVIDIA RTX 4090 Founders Edition 24GB', 'amount' => 4]);
        $gpu2 = Product::create(['name' => 'AMD Radeon RX 7900 XTX 24GB', 'amount' => 6]);

        $ramProduct1 = Product::create(['name' => 'Corsair Vengeance DDR5 16GB Stick', 'amount' => 30]);
        $ramProduct2 = Product::create(['name' => 'G.Skill Trident Z5 32GB Stick', 'amount' => 20]);

        $ssdProduct1 = Product::create(['name' => 'Samsung 990 Pro 2TB NVMe SSD', 'amount' => 25]);
        $ssdProduct2 = Product::create(['name' => 'Crucial T700 1TB Gen5 NVMe SSD', 'amount' => 15]);

        // Computers
        $comp1 = Computer::create([
            'mac_address' => '00:1A:2B:3C:4D:5E',
            'employee_id' => $emp1->id,
            'computer_name' => 'GA-DEV-WIN11-01',
            'ip_address' => '192.168.1.101',
            'bios_id' => $bios1->id,
            'motherboard_id' => $mb1->id,
            'cpu_id' => $cpu1->id,
            'gpu_id' => $gpu1->id,
        ]);

        $comp2 = Computer::create([
            'mac_address' => '00:1A:2B:3C:4D:6F',
            'employee_id' => $emp2->id,
            'computer_name' => 'GA-HR-DESKTOP-02',
            'ip_address' => '192.168.1.102',
            'bios_id' => $bios2->id,
            'motherboard_id' => $mb2->id,
            'cpu_id' => $cpu2->id,
            'gpu_id' => $gpu2->id,
        ]);

        // Memory Cards
        MemoryCard::create(['product_id' => $ramProduct1->id, 'computer_id' => $comp1->id]);
        MemoryCard::create(['product_id' => $ramProduct1->id, 'computer_id' => $comp1->id]);
        MemoryCard::create(['product_id' => $ramProduct2->id, 'computer_id' => $comp2->id]);

        // Storage
        Storage::create(['product_id' => $ssdProduct1->id, 'computer_id' => $comp1->id]);
        Storage::create(['product_id' => $ssdProduct2->id, 'computer_id' => $comp2->id]);

        // Detailed Computer Specs (with raw_json containing BIOS, Motherboard, CPU, RAM, Storage, GPU)
        ComputerSpec::create([
            'computer_name' => 'GA-DEV-WIN11-01',
            'uuid' => '4C4C4544-0034-3110-8032-B2C04F533233',
            'username' => 'Alex Mercer',
            'department' => 'IT',
            'ip_address' => '192.168.1.101',
            'mac_address' => '00:1a:2b:3c:4d:5e',
            'os_name' => 'Windows 11 Pro 64-bit',
            'cpu_name' => 'Intel Core i9-14900K',
            'cpu_cores' => 24,
            'cpu_threads' => 32,
            'ram_capacity' => 32.0,
            'gpu_name' => 'NVIDIA GeForce RTX 4090',
            'storage_capacity' => 6000.0,
            'raw_json' => [
                'Computer' => [
                    'Name' => 'GA-DEV-WIN11-01',
                    'Manufacturer' => 'Dell Inc.',
                    'Model' => 'OptiPlex 7090',
                ],
                'BIOS' => [
                    'Manufacturer' => 'American Megatrends Inc.',
                    'SerialNumber' => 'BIOS-99281-GA',
                ],
                'Motherboard' => [
                    'Manufacturer' => 'ASUSTeK COMPUTER INC.',
                    'Product' => 'ROG MAXIMUS Z790 HERO',
                    'SerialNumber' => 'MB-2026-9901',
                ],
                'CPU' => [
                    'Name' => 'Intel Core i9-14900K',
                    'NumberOfCores' => 24,
                    'NumberOfLogicalProcessors' => 32,
                ],
                'RAM' => [
                    'Count' => 2,
                    'Sticks' => [
                        [
                            'CapacityGB' => 16,
                            'BankLabel' => 'BANK 0',
                            'PartNumber' => 'COR-DDR5-16G',
                            'SerialNumber' => 'RAM-9921-A',
                        ],
                        [
                            'CapacityGB' => 16,
                            'BankLabel' => 'BANK 1',
                            'PartNumber' => 'COR-DDR5-16G',
                            'SerialNumber' => 'RAM-9921-B',
                        ],
                    ],
                ],
                'Storage' => [
                    'Count' => 2,
                    'Drives' => [
                        [
                            'Model' => 'Samsung 990 Pro 2TB SSD',
                            'SizeGB' => 2000,
                            'SerialNumber' => 'SSD-SAM-990P-2T',
                            'MediaType' => 'SSD',
                        ],
                        [
                            'Model' => 'Seagate Barracuda 4TB HDD',
                            'SizeGB' => 4000,
                            'SerialNumber' => 'HDD-SEA-4000-01',
                            'MediaType' => 'HDD',
                        ],
                    ],
                ],
                'GPU' => [
                    'Name' => 'NVIDIA GeForce RTX 4090',
                    'RAM' => 24,
                    'AdapterCompatibility' => 'NVIDIA',
                ],
            ],
        ]);

        ComputerSpec::create([
            'computer_name' => 'GA-HR-DESKTOP-02',
            'uuid' => '4C4C4544-0034-3110-8032-B2C04F533234',
            'username' => 'Sarah Connor',
            'department' => 'HR',
            'ip_address' => '192.168.1.102',
            'mac_address' => '00:1a:2b:3c:4d:6f',
            'os_name' => 'Windows 11 Enterprise',
            'cpu_name' => 'AMD Ryzen 7 7800X3D',
            'cpu_cores' => 8,
            'cpu_threads' => 16,
            'ram_capacity' => 32.0,
            'gpu_name' => 'AMD Radeon RX 7900 XTX',
            'storage_capacity' => 1000.0,
            'raw_json' => [
                'Computer' => [
                    'Name' => 'GA-HR-DESKTOP-02',
                    'Manufacturer' => 'Custom Workstation',
                    'Model' => 'AM5 Workstation',
                ],
                'BIOS' => [
                    'Manufacturer' => 'UEFI BIOS Inc.',
                    'SerialNumber' => 'BIOS-140-AMD',
                ],
                'Motherboard' => [
                    'Manufacturer' => 'MSI',
                    'Product' => 'MAG B650 TOMAHAWK WIFI',
                    'SerialNumber' => 'MB-2026-8802',
                ],
                'CPU' => [
                    'Name' => 'AMD Ryzen 7 7800X3D',
                    'NumberOfCores' => 8,
                    'NumberOfLogicalProcessors' => 16,
                ],
                'RAM' => [
                    'Count' => 1,
                    'Sticks' => [
                        [
                            'CapacityGB' => 32,
                            'BankLabel' => 'BANK 0',
                            'PartNumber' => 'GSK-DDR5-32G',
                            'SerialNumber' => 'RAM-8832-X',
                        ],
                    ],
                ],
                'Storage' => [
                    'Count' => 1,
                    'Drives' => [
                        [
                            'Model' => 'Crucial T700 1TB Gen5 NVMe SSD',
                            'SizeGB' => 1000,
                            'SerialNumber' => 'SSD-CRU-T700-1T',
                            'MediaType' => 'SSD',
                        ],
                    ],
                ],
                'GPU' => [
                    'Name' => 'AMD Radeon RX 7900 XTX',
                    'RAM' => 24,
                    'AdapterCompatibility' => 'Advanced Micro Devices, Inc.',
                ],
            ],
        ]);
    }
}
