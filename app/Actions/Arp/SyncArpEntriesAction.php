<?php

namespace App\Actions\Arp;

use App\Jobs\GetComputerSpecsJob;

class SyncArpEntriesAction
{
    public function __construct(
        protected NormalizeArpEntryAction $normalizeArpEntry,
        protected UpsertComputerFromArpEntryAction $upsertComputer,
    ) {}

    /**
     * @param  array<int, array<string, mixed>>  $entries
     * @return int Number of computers synced
     */
    public function execute(array $entries): int
    {
        $seenPairs = [];
        $synced = 0;

        foreach ($entries as $entry) {
            $normalized = $this->normalizeArpEntry->execute($entry);

            if ($normalized === null) {
                continue;
            }

            $pairKey = $normalized['ip'].'|'.$normalized['mac'];

            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            $this->upsertComputer->execute($normalized['ip'], $normalized['mac']);

            GetComputerSpecsJob::dispatch($normalized['ip'], $normalized['mac']);

            $synced++;
        }

        return $synced;
    }
}
