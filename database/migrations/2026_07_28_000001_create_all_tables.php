<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Departments Table
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        // 2. Employees Table
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->foreignId('department_id')
                ->nullable()
                ->constrained('departments')
                ->nullOnDelete();
            $table->timestamps();
        });

        // 3. Users Table
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('username')->unique();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('role')->default('IT Support Staff');
            $table->string('status')->default('Active');
            $table->string('password');
            $table->timestamps();
        });

        // 4. Computers Table
        Schema::create('computers', function (Blueprint $table) {
            $table->id();
            $table->string('mac_address')->unique();
            $table->string('name');
            $table->string('ip_address')->nullable();
            $table->foreignId('employee_id')
                ->nullable()
                ->constrained('employees')
                ->nullOnDelete();
            $table->timestamps();
        });

        // 5. Products Table
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type');
            $table->timestamps();
        });

        // 6. Product Assignments Table
        Schema::create('product_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')
                ->constrained('products')
                ->cascadeOnDelete();
            $table->foreignId('computer_id')
                ->constrained('computers')
                ->cascadeOnDelete();
            $table->string('serial_number')->nullable();
            $table->timestamps();
        });

        // 7. Memory Cards Table
        Schema::create('memory_cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')
                ->constrained('products')
                ->cascadeOnDelete();
            $table->foreignId('computer_id')
                ->constrained('computers')
                ->cascadeOnDelete();
            $table->timestamps();
        });

        // 8. Storage Table
        Schema::create('storage', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')
                ->constrained('products')
                ->cascadeOnDelete();
            $table->foreignId('computer_id')
                ->constrained('computers')
                ->cascadeOnDelete();
            $table->timestamps();
        });

        // 9. Serials Table
        Schema::create('serials', function (Blueprint $table) {
            $table->id();
            $table->string('serial_number');
            $table->foreignId('product_id')
                ->constrained('products')
                ->cascadeOnDelete();
            $table->foreignId('computer_id')
                ->nullable()
                ->constrained('computers')
                ->nullOnDelete();
            $table->timestamps();
        });

        // 10. Computer Specs Table
        Schema::create('computer_specs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('computer_id')
                ->nullable()
                ->constrained('computers')
                ->nullOnDelete();
            $table->string('computer_name');
            $table->uuid('uuid')->nullable();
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
        Schema::dropIfExists('serials');
        Schema::dropIfExists('storage');
        Schema::dropIfExists('memory_cards');
        Schema::dropIfExists('product_assignments');
        Schema::dropIfExists('products');
        Schema::dropIfExists('computers');
        Schema::dropIfExists('users');
        Schema::dropIfExists('employees');
        Schema::dropIfExists('departments');
    }
};
