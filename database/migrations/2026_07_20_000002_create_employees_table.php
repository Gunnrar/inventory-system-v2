<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('mac_address');
            // $table->string('email')->unique()->nullable();
            // $table->string('department')->nullable();
            // $table->string('assigned_cpu')->nullable();
            // $table->string('assigned_ram')->nullable();
            // $table->string('assigned_gpu')->nullable();
            // $table->string('assigned_storage')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};
