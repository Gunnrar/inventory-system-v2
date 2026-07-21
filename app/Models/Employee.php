<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Employee extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'email',
        'department',
        'assigned_cpu',
        'assigned_ram',
        'assigned_gpu',
        'assigned_storage',
    ];

    /**
     * Get the login logs associated with this employee.
     */
    public function loginLogs(): HasMany
    {
        return $this->hasMany(LoginLog::class);
    }
}
