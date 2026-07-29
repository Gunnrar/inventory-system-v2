<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Safely deduplicate products before adding the unique index.
        // For each group of duplicate (name, type), keep the lowest id,
        // reassign all product_assignments to point to the kept product,
        // then delete the duplicate product rows.

        // 1. Find all duplicate product IDs (the ones that will be deleted)
        $duplicateIds = DB::table('products')
            ->select('products.id')
            ->whereIn('products.id', function ($query) {
                $query->select('p.id')
                    ->from('products as p')
                    ->whereRaw('p.id NOT IN (SELECT MIN(p2.id) FROM products as p2 GROUP BY p2.name, p2.type)');
            })
            ->pluck('id');

        if ($duplicateIds->isNotEmpty()) {
            // 2. For each duplicate, find the kept product (the one with the lowest id for that name/type)
            $duplicates = DB::table('products')
                ->whereIn('id', $duplicateIds)
                ->get();

            foreach ($duplicates as $dup) {
                $kept = DB::table('products')
                    ->where('name', $dup->name)
                    ->where('type', $dup->type)
                    ->orderBy('id')
                    ->first();

                if ($kept && $kept->id !== $dup->id) {
                    // 3. Reassign product_assignments to point to the kept product
                    // Only reassign if there isn't already an assignment for the same computer+serial
                    DB::table('product_assignments')
                        ->where('product_id', $dup->id)
                        ->whereNotExists(function ($query) use ($kept) {
                            $query->select(DB::raw(1))
                                ->from('product_assignments as pa2')
                                ->whereColumn('pa2.computer_id', 'product_assignments.computer_id')
                                ->where('pa2.product_id', $kept->id)
                                ->whereColumn('pa2.serial_number', 'product_assignments.serial_number');
                        })
                        ->update(['product_id' => $kept->id]);
                }
            }

            // 4. Delete the duplicate product rows
            DB::table('products')
                ->whereIn('id', $duplicateIds)
                ->delete();
        }

        Schema::table('products', function (Blueprint $table) {
            $table->unique(['name', 'type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique(['name', 'type']);
        });
    }
};
