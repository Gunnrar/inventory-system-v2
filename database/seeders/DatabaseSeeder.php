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
                'name' => 'Administrator',
                'email' => 'admin@ga.com',
                'password' => bcrypt('password'),
                'role' => 'IT Administrator',
                'status' => 'Active',
            ]
        );

        // Run Inventory Seeder
        // $this->call([
        //     ComputerInventorySeeder::class,
        // ]);
    }
}
