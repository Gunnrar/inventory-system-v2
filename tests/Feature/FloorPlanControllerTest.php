<?php

namespace Tests\Feature;

use App\Models\FloorPlanElement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FloorPlanControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'role' => 'IT Administrator',
        ]);
    }

    public function test_can_list_floor_plan_elements(): void
    {
        FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 10,
            'y' => 20,
        ]);

        $response = $this->actingAs($this->adminUser)->getJson('/api/floor-plan-elements?zone=Main+Office');

        $response->assertStatus(200)->assertJsonCount(1);
    }

    public function test_can_create_floor_plan_element_with_default_zone_fallback(): void
    {
        $response = $this->actingAs($this->adminUser)->postJson('/api/floor-plan-elements', [
            'type' => 'table',
            'x' => 10,
            'y' => 20,
            'width' => 10,
            'height' => 6,
            'rotation' => 0,
            'zone' => '',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('floor_plan_elements', [
            'type' => 'table',
            'zone' => 'Main Office',
        ]);
    }

    public function test_can_delete_floor_plan_element(): void
    {
        $element = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 10,
            'y' => 20,
        ]);

        $response = $this->actingAs($this->adminUser)->deleteJson("/api/floor-plan-elements/{$element->id}");

        $response->assertStatus(204);
        $this->assertDatabaseMissing('floor_plan_elements', [
            'id' => $element->id,
        ]);
    }
}
