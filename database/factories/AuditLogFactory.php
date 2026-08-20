<?php

namespace Database\Factories;

use App\Models\AuditLog;
use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AuditLog>
 */
class AuditLogFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    protected $model = AuditLog::class;

    public function definition(): array
    {
        $action = fake()->randomElement(['create', 'update', 'delete', 'login', 'logout', 'export', 'scan', 'assign', 'unassign']);
        $entityType = fake()->randomElement(['computer', 'employee', 'department', 'product', 'user', 'product_assignment', 'floor_plan_element']);

        [$entityId, $entityLabel] = $this->resolveEntity($entityType);

        $user = User::inRandomOrder()->first();

        return [
            //
            'user_id' => $user?->id,
            'user_name' => $user?->name,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'entity_label' => $entityLabel,
            'changes' => in_array($action, ['create', 'delete', 'login', 'logout', 'scan'], true)
                ? null
                : [
                    'name' => [
                        'old' => fake()->words(2, true),
                        'new' => fake()->words(2, true),
                    ],
                ],
            'metadata' => fake()->boolean(20) ? ['note' => fake()->sentence()] : null,
            'ip_address' => fake()->ipv4(),
            'created_at' => fake()->dateTimeBetween('-6 months', 'now'),
        ];
    }

    private function resolveEntity(string $entityType): array
    {
        $model = match ($entityType) {
            'computer' => Computer::inRandomOrder()->first(),
            'employee' => Employee::inRandomOrder()->first(),
            'department' => Department::inRandomOrder()->first(),
            'product' => Product::inRandomOrder()->first(),
            'user' => User::inRandomOrder()->first(),
            default => null,
        };

        if ($model) {
            $label = $model->name ?? $model->mac_address ?? ($entityType.'#'.$model->id);

            return [$model->id, $label];
        }

        return [fake()->numberBetween(1, 500), ucfirst($entityType).' '.fake()->numberBetween(1, 999)];
    }
}
