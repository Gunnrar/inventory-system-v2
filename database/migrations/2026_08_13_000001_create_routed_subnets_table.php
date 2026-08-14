<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('routed_subnets', function (Blueprint $table) {
            $table->id();
            // Three-octet IPv4 subnet prefix (e.g. 192.168.10). No CIDR, no host octet.
            $table->string('subnet', 15)->unique();
            // Last host number scanned in this subnet (0..255).
            $table->unsignedTinyInteger('max_host')->default(255);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('routed_subnets');
    }
};
