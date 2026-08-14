<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('routed_subnets', function (Blueprint $table) {
            // Enable/disable this subnet during full scans. Defaults to true (enabled).
            $table->boolean('enabled')->default(true);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('routed_subnets', function (Blueprint $table) {
            $table->dropColumn('enabled');
        });
    }
};
