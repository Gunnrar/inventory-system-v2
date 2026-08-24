<?php

namespace Database\Seeders;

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
                'password' => 'password',
                'role' => 'IT Administrator',
            ]
        );

        // IT Support Staff User
        User::updateOrCreate(
            ['username' => 'support'],
            [
                'name' => 'Support Specialist',
                'password' => 'password',
                'role' => 'IT Support Staff',
            ]
        );

        $this->call([
            DepartmentSeeder::class,
            RoutedSubnetSeeder::class,
            ComputerInventorySeeder::class,
            AuditLogSeeder::class,
            FloorPlanSeeder::class,
        ]);
    }
}
