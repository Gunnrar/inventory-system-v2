<?php

namespace App\Actions\Computer;

use App\Models\Computer;

class RemoveFromWhitelist
{
    /**
     * Clear a computer's scan status and failure history, returning it to
     * normal ARP-triggered scanning. This is the escape hatch for any
     * blacklist mechanism: since blacklisting is based on an ambiguous
     * signal (connection failure), a misclassified computer must always
     * be fully recoverable through this single, explicit action.
     */
    public function handle(Computer $computer): Computer
    {
        $computer->update([
            'is_whitelisted' => false,
        ]);

        return $computer->fresh();
    }
}
