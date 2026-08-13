<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string $type
 * @property string|null $label
 * @property int $x
 * @property int $y
 * @property int $width
 * @property int $height
 * @property int $rotation
 * @property int|null $computer_id
 * @property int|null $employee_id
 * @property string $zone
 * @property-read Computer|null $computer
 * @property-read Employee|null $employee
 */
class FloorPlanElement extends Model
{
    use HasFactory;

    protected $fillable = [
        'type',
        'label',
        'x',
        'y',
        'width',
        'height',
        'rotation',
        'computer_id',
        'employee_id',
        'zone',
    ];

    public function computer(): BelongsTo
    {
        return $this->belongsTo(Computer::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
