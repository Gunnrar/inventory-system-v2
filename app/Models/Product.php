<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $low_stock_threshold
 * @property array $assigned_employees
 * @property string $category
 */
class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'sku',
        'specs',
        'description',
        'price',
        'quantity',
        'low_stock_threshold',
        'category',
    ];

    protected $appends = ['status'];

    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function getStatusAttribute(): string
    {
        if ($this->quantity <= 0) {
            return 'out_of_stock';
        }
        if ($this->quantity <= $this->low_stock_threshold) {
            return 'low_stock';
        }

        return 'in_stock';
    }

    public function cpuComputers(): HasMany
    {
        return $this->hasMany(Computer::class, 'cpu_id');
    }

    public function motherboardComputers(): HasMany
    {
        return $this->hasMany(Computer::class, 'motherboard_id');
    }

    public function gpuComputers(): HasMany
    {
        return $this->hasMany(Computer::class, 'gpu_id');
    }

    public function storages(): HasMany
    {
        return $this->hasMany(Storage::class);
    }

    public function rams(): HasMany
    {
        return $this->hasMany(Ram::class);
    }

    public function computersWithRam(): BelongsToMany
    {
        return $this->belongsToMany(Computer::class, 'ram')
            ->withTimestamps();
    }

    public function computersWithStorage(): BelongsToMany
    {
        return $this->belongsToMany(Computer::class, 'storage')
            ->withTimestamps();
    }
}
