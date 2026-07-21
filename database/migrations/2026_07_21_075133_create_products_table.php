<?php
// app/Models/Product.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    /**
     * Get the computers using this product as a CPU.
     */
    public function cpuComputers(): HasMany
    {
        return $this->hasMany(Computer::class, 'cpu_id');
    }

    /**
     * Get the computers using this product as a motherboard.
     */
    public function motherboardComputers(): HasMany
    {
        return $this->hasMany(Computer::class, 'motherboard_id');
    }

    /**
     * Get the computers using this product as a GPU.
     */
    public function gpuComputers(): HasMany
    {
        return $this->hasMany(Computer::class, 'gpu_id');
    }

    /**
     * Get the storage entries using this product.
     */
    public function storages(): HasMany
    {
        return $this->hasMany(Storage::class);
    }

    /**
     * Get the RAM entries using this product.
     */
    public function rams(): HasMany
    {
        return $this->hasMany(Ram::class);
    }
}