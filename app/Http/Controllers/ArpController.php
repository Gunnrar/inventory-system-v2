<?php

namespace App\Http\Controllers;

use App\Actions\Arp\FetchArpTableAction;
use App\Actions\Arp\SyncArpEntriesAction;
use Exception;
use Illuminate\Http\JsonResponse;

class ArpController extends Controller
{
    public function __construct(
        protected FetchArpTableAction $fetchArpTable,
        protected SyncArpEntriesAction $syncArpEntries
    ) {}

    /** Proxy ARP data collected by the scanner service. */
    public function index(): JsonResponse
    {
        $result = null;

        // ── Retrieve ARP table (HTTP preferred, SSH fallback) ───────────────
        try {
            $result = $this->fetchArpTable->execute();
        } catch (Exception $e) {
            logger()->warning('ARP: scanner failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => $e->getMessage(),
            ], $e->getCode() >= 400 ? $e->getCode() : 503);
        }

        $this->syncArpEntries->execute($result['entries']);

        return response()->json($result);
    }
}
