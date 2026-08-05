<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin / System User
        User::updateOrCreate(
            ['username' => 'admin'],
            [
                'name' => 'System Administrator',
                'email' => 'admin@ga.com',
                'password' => bcrypt('password'),
                'role' => 'IT Administrator',
                'status' => 'Active',
            ]
        );

        // Support Staff User
        // IT Support Staff User
        User::updateOrCreate(
            ['username' => 'support'],
            [
                'name' => 'Support Specialist',
                'email' => 'support@ga.com',
                'password' => bcrypt('password'),
                'role' => 'IT Support Staff',
                'status' => 'Active',
            ]
        );

        // Department Seeders (IT & Marketing)
        Department::updateOrCreate(['name' => 'IT']);
        Department::updateOrCreate(['name' => 'Marketing']);

        // Run Inventory Seeder
        $this->call([
            ComputerInventorySeeder::class,
        ]);
    }
}
