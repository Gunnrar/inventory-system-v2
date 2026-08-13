<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('floor_plan_elements', function (Blueprint $table) {
            $table->id();
            $table->string('type'); // single_desk, double_desk, conference_table, executive_desk, cubicle, seat, divider
            $table->string('label')->nullable();
            $table->integer('x')->default(0);
            $table->integer('y')->default(0);
            $table->integer('width')->default(1);
            $table->integer('height')->default(1);
            $table->string('zone')->default('Main Office');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('floor_plan_elements');
    }
};
