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
        Schema::table('employees', function (Blueprint $table) {
            //
            // $table->string('mac_address')->nullable();
            $table->string('assigned_cpu')->nullable();
            $table->string('assigned_ram')->nullable();
            $table->string('assigned_gpu')->nullable();
            $table->string('assigned_storage')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            //
            $table->dropColumn(['mac_address', 'assigned_cpu', 'assigned_ram', 'assigned_gpu', 'assigned_storage']);
        });
    }
};
