<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_assignment', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('computer_id')->constrained()->cascadeOnDelete();
            $table->string('serial_number')->nullable();
            $table->timestamps();

            $table->unique(['product_id', 'computer_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_assignment');
    }
};