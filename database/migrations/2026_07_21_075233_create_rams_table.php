<?php
// app/Models/Ram.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Ram extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'ram';

    /**
     * Get the computer this RAM module belongs to.
     */
    public function computer(): BelongsTo
    {
        return $this->belongsTo(Computer::class);
    }

    /**
     * Get the product record for this RAM module.
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}