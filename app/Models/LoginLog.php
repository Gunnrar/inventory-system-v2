<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LoginLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'employee_name',
        'action',
        'specs_cpu',
        'specs_ram',
        'specs_gpu',
        'specs_storage',
    ];

    /**
     * Get the employee that performed the action.
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
