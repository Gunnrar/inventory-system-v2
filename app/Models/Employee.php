<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * TODO: Placeholder Employee model implementation.
 * This placeholder exists to allow compilation and test execution until the full Employee module is implemented.
 * Replace this implementation with the real Employee module later.
 */
class Employee extends Model
{
    use HasFactory;

    /**
     * TODO: Placeholder fillable attributes for Employee model.
     * Update these fields when implementing the full Employee module.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'department',
        'assigned_cpu',
        'assigned_ram',
        'assigned_gpu',
        'assigned_storage',
    ];
}
