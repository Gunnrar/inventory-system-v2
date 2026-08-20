<?php

namespace App\Actions\Computer;

use App\Models\Computer;

class ClearWhitelist
{
    public function handle(): int
    {
        return Computer::where('is_whitelisted', true)->update(['is_whitelisted' => false]);
    }
}
