<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property-read Computer|null $computer
 */
class Employee extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'department_id',
        'mac_address',
        // 'email',
        // 'assigned_cpu',
        // 'assigned_ram',
        // 'assigned_gpu',
        // 'assigned_storage',
    ];

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function computer(): HasOne
    {
        return $this->hasOne(Computer::class);
    }
}
