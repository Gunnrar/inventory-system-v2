<?php

namespace App\Actions\Computer;

use App\Models\Computer;

class DeleteComputer
{
    public function handle(Computer $computer): void
    {
        // Delete product assignments first to avoid FK constraint issues
        $computer->productAssignments()->delete();

        // Delete the computer record
        $computer->delete();
    }
}
