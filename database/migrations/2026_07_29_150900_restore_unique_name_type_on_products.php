<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * A Product represents a hardware model, not an individual physical component.
     * Two identical RAM sticks with different serial numbers should reference the
     * same Product record. This restores the unique (name, type) constraint and
     * removes the non-unique index that replaced it.
     */
    public function up(): void
    {
        // First, deduplicate products before adding the unique constraint.
        // For each group of duplicate (name, type), keep the lowest id,
        // reassign all product_assignments and downstream references to point
        // to the kept product, then delete the duplicate product rows.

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

                    // 4. Reassign memory_cards to point to the kept product
                    DB::table('memory_cards')
                        ->where('product_id', $dup->id)
                        ->whereNotExists(function ($query) use ($kept) {
                            $query->select(DB::raw(1))
                                ->from('memory_cards as mc2')
                                ->whereColumn('mc2.computer_id', 'memory_cards.computer_id')
                                ->where('mc2.product_id', $kept->id);
                        })
                        ->update(['product_id' => $kept->id]);

                    // 5. Reassign storage to point to the kept product
                    DB::table('storage')
                        ->where('product_id', $dup->id)
                        ->whereNotExists(function ($query) use ($kept) {
                            $query->select(DB::raw(1))
                                ->from('storage as s2')
                                ->whereColumn('s2.computer_id', 'storage.computer_id')
                                ->where('s2.product_id', $kept->id);
                        })
                        ->update(['product_id' => $kept->id]);
                }
            }

            // 6. Delete the duplicate product rows
            DB::table('products')
                ->whereIn('id', $duplicateIds)
                ->delete();
        }

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['name', 'type']);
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
            $table->index(['name', 'type']);
        });
    }
};
