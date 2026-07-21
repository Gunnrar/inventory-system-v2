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
        Schema::create('computer_specs', function (Blueprint $table) {
            $table->id();
            $table->string('computer_name');
            $table->string('uuid')->nullable()->index();
            $table->string('username')->nullable();
            $table->string('ip_address')->nullable();
            $table->string('mac_address')->nullable();
            $table->string('os_name')->nullable();
            $table->string('cpu_name')->nullable();
            $table->integer('cpu_cores')->nullable();
            $table->integer('cpu_threads')->nullable();
            $table->double('ram_capacity')->nullable(); // Total RAM in GB
            $table->string('gpu_name')->nullable();
            $table->double('storage_capacity')->nullable(); // Total Storage in GB
            $table->jsonb('raw_json')->nullable(); // Stores full specs payload
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('computer_specs');
    }
};
