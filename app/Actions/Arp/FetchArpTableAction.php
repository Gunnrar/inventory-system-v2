<?php

namespace App\Actions\Arp;

use App\Services\ArpScannerService;
use Exception;

class FetchArpTableAction
{
    protected ArpScannerService $arpScannerService;

    public function __construct(ArpScannerService $arpScannerService)
    {
        $this->arpScannerService = $arpScannerService;
    }

    /**
     * @return array{entries: array<int, array<string, mixed>>, scan_scope: array<string, mixed>|null, no_targets?: bool, message?: string}
     *
     * @throws Exception
     */
    public function execute(): array
    {
        return $this->arpScannerService->getArpTable();
    }
}
