<?php

namespace Database\Seeders;

use App\Models\FloorPlanElement;
use Illuminate\Database\Seeder;

class FloorPlanSeeder extends Seeder
{
    public function run(): void
    {
        $jsonPath = database_path('seeders/floor_plan_elements.json');

        if (! file_exists($jsonPath)) {
            return;
        }

        $elements = json_decode((string) file_get_contents($jsonPath), true);

        if (! is_array($elements) || empty($elements)) {
            return;
        }

        // If there are already floor plan elements in the database, do not duplicate
        if (FloorPlanElement::count() > 0) {
            return;
        }

        foreach ($elements as $item) {
            FloorPlanElement::create([
                'type' => $item['type'] ?? 'table',
                'label' => $item['label'] ?? null,
                'x' => (int) ($item['x'] ?? 0),
                'y' => (int) ($item['y'] ?? 0),
                'width' => (int) ($item['width'] ?? 120),
                'height' => (int) ($item['height'] ?? 72),
                'rotation' => (int) ($item['rotation'] ?? 0),
                'zone' => $item['zone'] ?? 'IT',
            ]);
        }
    }
}
