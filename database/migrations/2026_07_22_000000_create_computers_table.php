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
        if (! Schema::hasTable('computers')) {
            Schema::create('computers', function (Blueprint $table) {
                $table->id();
                $table->string('mac_address')->unique();
                $table->string('ip_address');
                $table->string('computer_name')->nullable();
                $table->foreignId('cpu_id')->nullable();
                $table->foreignId('motherboard_id')->nullable();
                $table->foreignId('employee_id')->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('computers');
    }
};
