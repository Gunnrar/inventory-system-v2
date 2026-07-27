<?php

namespace Database\Seeders;

use App\Models\Computer;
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

        // Hardware Products
        $cpu1 = Product::create(['name' => 'Intel Core i9-14900K', 'amount' => 549.99]);
        $cpu2 = Product::create(['name' => 'AMD Ryzen 7 7800X3D', 'amount' => 389.00]);

        $mb1 = Product::create(['name' => 'ASUS ROG MAXIMUS Z790 HERO', 'amount' => 629.99]);
        $mb2 = Product::create(['name' => 'MSI MAG B650 TOMAHAWK WIFI', 'amount' => 219.99]);

        $bios1 = Product::create(['name' => 'American Megatrends Inc. v2.10', 'amount' => 0.00]);
        $bios2 = Product::create(['name' => 'UEFI BIOS v1.40', 'amount' => 0.00]);

        $gpu1 = Product::create(['name' => 'NVIDIA RTX 4090 Founders Edition 24GB', 'amount' => 1599.99]);
        $gpu2 = Product::create(['name' => 'AMD Radeon RX 7900 XTX 24GB', 'amount' => 959.00]);

        $ramProduct1 = Product::create(['name' => 'Corsair Vengeance DDR5 16GB Stick', 'amount' => 59.99]);
        $ramProduct2 = Product::create(['name' => 'G.Skill Trident Z5 32GB Stick', 'amount' => 109.99]);

        $ssdProduct1 = Product::create(['name' => 'Samsung 990 Pro 2TB NVMe SSD', 'amount' => 169.99]);
        $ssdProduct2 = Product::create(['name' => 'Crucial T700 1TB Gen5 NVMe SSD', 'amount' => 149.00]);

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
    }
}
