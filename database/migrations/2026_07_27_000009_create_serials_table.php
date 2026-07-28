<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('serials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')
                ->constrained('products')
                ->cascadeOnDelete();
            $table->foreignId('computer_id')
                ->nullable()
                ->constrained('computers')
                ->nullOnDelete();
            $table->string('serial_number')->unique();
            $table->enum('component_type', [
                'bios',
                'motherboard',
                'cpu',
                'gpu',
                'ram',
                'storage',
                'other',
            ]);
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('serials');
    }
};
