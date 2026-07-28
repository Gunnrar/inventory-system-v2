<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('computer_specs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('computer_id')
                ->nullable()
                ->constrained('computers')
                ->nullOnDelete();
            $table->string('computer_name');
            $table->string('username')->nullable();
            $table->string('department')->nullable();
            $table->string('ip_address')->nullable();
            $table->string('mac_address')->nullable();
            $table->string('os_name')->nullable();
            $table->string('cpu_name')->nullable();
            $table->integer('cpu_cores')->nullable();
            $table->integer('cpu_threads')->nullable();
            $table->double('ram_capacity')->nullable();
            $table->string('gpu_name')->nullable();
            $table->double('storage_capacity')->nullable();
            $table->json('raw_json')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('computer_specs');
    }
};
