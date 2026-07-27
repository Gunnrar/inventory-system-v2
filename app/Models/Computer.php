<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $mac_address
 * @property int|null $employee_id
 * @property string|null $computer_name
 * @property string $ip_address
 * @property int|null $bios_id
 * @property int|null $motherboard_id
 * @property int|null $cpu_id
 * @property int|null $gpu_id
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 */
class Computer extends Model
{
    use HasFactory;

    protected $fillable = [
        'mac_address',
        'employee_id',
        'computer_name',
        'ip_address',
        'bios_id',
        'motherboard_id',
        'cpu_id',
        'gpu_id',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function bios(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'bios_id');
    }

    public function motherboard(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'motherboard_id');
    }

    public function cpu(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'cpu_id');
    }

    public function gpu(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'gpu_id');
    }

    public function memoryCards(): HasMany
    {
        return $this->hasMany(MemoryCard::class);
    }

    public function storages(): HasMany
    {
        return $this->hasMany(Storage::class);
    }
}
