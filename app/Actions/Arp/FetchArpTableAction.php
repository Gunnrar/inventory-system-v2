<?php

namespace App\Actions\Arp;

use App\Services\ArpScannerService;
use Exception;

class FetchArpTableAction
{
    public function __construct(
        protected ArpScannerService $arpScannerService,
    ) {}

    /**
     * @return array{entries: array<int, array<string, mixed>>}
     *
     * @throws Exception
     */
    public function execute(): array
    {
        return $this->arpScannerService->getArpTable();
    }
}
