<?php
// app/Models/Storage.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Storage extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'storage';

    /**
     * Get the computer this storage device belongs to.
     */
    public function computer(): BelongsTo
    {
        return $this->belongsTo(Computer::class);
    }

    /**
     * Get the product record for this storage device.
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}