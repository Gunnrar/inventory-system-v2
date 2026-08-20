<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $mac_address
 * @property string|null $name
 * @property string|null $ip_address
 * @property int|null $employee_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Employee|null $employee
 * @property-read Collection<int, ProductAssignment> $productAssignments
 */
class Computer extends Model
{
    use HasFactory;

    protected $fillable = [
        'mac_address',
        'name',
        'ip_address',
        'employee_id',
        'scan_status',
        'is_whitelisted',
        'grid_x',
        'grid_y',
        'grid_zone',
    ];

    protected $casts = [
        'is_whitelisted' => 'boolean',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function productAssignments(): HasMany
    {
        return $this->hasMany(ProductAssignment::class);
    }
}
