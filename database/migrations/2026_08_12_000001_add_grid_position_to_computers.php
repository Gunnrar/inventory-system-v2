<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('computers', function (Blueprint $table) {
            $table->integer('grid_x')->nullable()->after('employee_id');
            $table->integer('grid_y')->nullable()->after('grid_x');
            $table->string('grid_zone')->nullable()->default('Main Office')->after('grid_y');
        });
    }

    public function down(): void
    {
        Schema::table('computers', function (Blueprint $table) {
            $table->dropColumn(['grid_x', 'grid_y', 'grid_zone']);
        });
    }
};
