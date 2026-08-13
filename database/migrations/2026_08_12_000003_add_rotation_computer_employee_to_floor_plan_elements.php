<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('floor_plan_elements', function (Blueprint $table) {
            $table->integer('rotation')->default(0)->after('height');
            $table->foreignId('computer_id')->nullable()->after('rotation')->constrained('computers')->nullOnDelete();
            $table->foreignId('employee_id')->nullable()->after('computer_id')->constrained('employees')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('floor_plan_elements', function (Blueprint $table) {
            $table->dropForeign(['employee_id']);
            $table->dropForeign(['computer_id']);
            $table->dropColumn(['rotation', 'computer_id', 'employee_id']);
        });
    }
};
