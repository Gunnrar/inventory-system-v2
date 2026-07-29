<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * RAM and Storage components are physical devices identified by serial number.
     * Two identical RAM sticks with different serials must be separate product records.
     * This migration removes the unique constraint to allow duplicate (name, type)
     * entries, and replaces it with a non-unique index for query performance.
     */
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique(['name', 'type']);
            $table->index(['name', 'type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['name', 'type']);
            $table->unique(['name', 'type']);
        });
    }
};
