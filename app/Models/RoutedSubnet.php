<?php

namespace App\Models;

use Database\Factories\RoutedSubnetFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $subnet
 * @property int $max_host
 * @property bool $enabled
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class RoutedSubnet extends Model
{
    /** @use HasFactory<RoutedSubnetFactory> */
    use HasFactory;

    protected $fillable = [
        'subnet',
        'max_host',
        'enabled',
    ];

    protected function casts(): array
    {
        return [
            'max_host' => 'integer',
            'enabled' => 'boolean',
        ];
    }
}
