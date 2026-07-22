<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property-read \App\Models\Product|null $cpu
 * @property-read \App\Models\Product|null $gpu
 * @property-read \Illuminate\Database\Eloquent\Collection|\App\Models\Ram[] $rams
 * @property-read \Illuminate\Database\Eloquent\Collection|\App\Models\Storage[] $storages
 */
class Computer extends Model
{
    protected $fillable = [
        'name',
        'mac_address',
        'ip_address',
        'cpu_id',
        'motherboard_id',
        'gpu_id',
        'employee_id',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function cpu(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'cpu_id');
    }

    public function motherboard(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'motherboard_id');
    }

    public function gpu(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'gpu_id');
    }

    public function storages(): HasMany
    {
        return $this->hasMany(Storage::class);
    }

    public function rams(): HasMany
    {
        return $this->hasMany(Ram::class);
    }

    public function installedRams(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'ram')
            ->withTimestamps();
    }

    public function installedStorages(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'storage')
            ->withTimestamps();
    }
}
