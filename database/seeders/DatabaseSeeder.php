<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin / System User
        User::firstOrCreate(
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
        User::firstOrCreate(
            ['username' => 'support'],
            [
                'name' => 'Support Specialist',
                'email' => 'support@ga.com',
                'password' => bcrypt('password'),
                'role' => 'IT Support Staff',
                'status' => 'Active',
            ]
        );

        // Run Inventory Seeder
        // $this->call([
        //     ComputerInventorySeeder::class,
        // ]);
    }
}
