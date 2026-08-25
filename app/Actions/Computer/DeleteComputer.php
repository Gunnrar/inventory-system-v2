<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\FloorPlanElement;

class DeleteComputer
{
    public function handle(Computer $computer): void
    {
        // Unmount and clear any floor plan element
        FloorPlanElement::where('computer_id', $computer->id)->update(['computer_id' => null, 'employee_id' => null]);

        // Delete product assignments first to avoid FK constraint issues
        $computer->productAssignments()->delete();

        // Delete the computer record
        $computer->delete();
    }
}
