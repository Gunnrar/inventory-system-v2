<?php

namespace Database\Seeders;

use App\Models\RoutedSubnet;
use Illuminate\Database\Seeder;

class RoutedSubnetSeeder extends Seeder
{
    /**
     * Seed the default inventory subnets that Full Scan is allowed to scan.
     *
     * The database is the single source of truth for Full Scan targets. These
     * three subnets are created with the maximum host range (255) so a fresh
     * installation scans the entire .1-.255 host range by default.
     *
     * firstOrCreate() keeps this idempotent and, unlike updateOrCreate, never
     * overwrites an administrator's edits to max_host on a pre-existing default
     * prefix, and never touches user-added subnets. Running the seeder again
     * after configuration is safe.
     */
    public function run(): void
    {
        foreach (['192.168.10', '192.168.20', '192.168.150'] as $subnet) {
            RoutedSubnet::firstOrCreate(
                ['subnet' => $subnet],
                ['max_host' => 255, 'enabled' => true],
            );
        }
    }
}
