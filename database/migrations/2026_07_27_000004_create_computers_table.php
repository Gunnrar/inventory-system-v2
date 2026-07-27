<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('computers', function (Blueprint $table) {
            $table->id();
            $table->string('mac_address')->unique();
            $table->foreignId('employee_id')
                ->nullable()
                ->constrained('employees')
                ->nullOnDelete();
            $table->string('computer_name')->nullable();
            $table->string('ip_address');
            $table->foreignId('bios_id')
                ->nullable()
                ->constrained('products')
                ->nullOnDelete();
            $table->foreignId('motherboard_id')
                ->nullable()
                ->constrained('products')
                ->nullOnDelete();
            $table->foreignId('cpu_id')
                ->nullable()
                ->constrained('products')
                ->nullOnDelete();
            $table->foreignId('gpu_id')
                ->nullable()
                ->constrained('products')
                ->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('computers');
    }
};
