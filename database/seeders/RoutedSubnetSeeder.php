<?php

namespace Database\Seeders;

use App\Models\RoutedSubnet;
use Illuminate\Database\Seeder;

class RoutedSubnetSeeder extends Seeder
{
    /**
     * Seed the initial routed-subnet configuration.
     *
     * Preserves the previous development setup (192.168.10 with max host 10)
     * that used to live in ARP_SCANNER_ROUTED_SUBNETS / ARP_SCANNER_ROUTED_MAX_HOST.
     * updateOrCreate() keeps this idempotent — re-running the seeder never
     * duplicates the subnet record.
     */
    public function run(): void
    {
        RoutedSubnet::updateOrCreate(
            ['subnet' => '192.168.10'],
            ['max_host' => 10],
        );
    }
}
