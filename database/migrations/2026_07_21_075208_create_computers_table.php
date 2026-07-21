<?php
// app/Models/Computer.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Computer extends Model
{
    /**
     * Get the CPU product installed in this computer.
     */
    public function cpu(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'cpu_id');
    }

    /**
     * Get the motherboard product installed in this computer.
     */
    public function motherboard(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'motherboard_id');
    }

    /**
     * Get the GPU product installed in this computer.
     */
    public function gpu(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'gpu_id');
    }

    /**
     * Get the storage devices installed in this computer.
     */
    public function storages(): HasMany
    {
        return $this->hasMany(Storage::class);
    }

    /**
     * Get the RAM modules installed in this computer.
     */
    public function rams(): HasMany
    {
        return $this->hasMany(Ram::class);
    }
}