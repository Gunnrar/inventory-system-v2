<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductAssignment extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'computer_id',
        'serial_number',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function computer(): BelongsTo
    {
        return $this->belongsTo(Computer::class);
    }

    /**
     * Normalize the serial_number before persisting.
     *
     * Converts empty strings, whitespace-only values, and placeholder strings
     * like "none", "n/a", "unknown" (case-insensitive) to SQL NULL so the
     * database always stores a proper null for missing serial numbers.
     */
    public function setSerialNumberAttribute(mixed $value): void
    {
        if ($value === null) {
            $this->attributes['serial_number'] = null;

            return;
        }

        $value = trim($value);

        if ($value === '' || in_array(strtolower($value), ['none', 'n/a', 'unknown'], true)) {
            $value = null;
        }

        $this->attributes['serial_number'] = $value;
    }
}
