<?php

namespace App\Http\Controllers;

use App\Actions\Arp\FetchArpTableAction;
use App\Actions\Arp\SyncArpEntriesAction;
use App\Models\RoutedSubnet;
use App\Services\Arp\RoutedSubnetDiscoverer;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ArpController extends Controller
{
    public function __construct(
        protected FetchArpTableAction $fetchArpTable,
        protected SyncArpEntriesAction $syncArpEntries,
        protected RoutedSubnetDiscoverer $discoverer
    ) {}

    /** Proxy ARP data collected by the scanner service. */
    public function index(): JsonResponse
    {
        $result = null;

        // Retrieve ARP table (HTTP preferred, SSH fallback)
        try {
            $result = $this->fetchArpTable->execute();
        } catch (Exception $e) {
            logger()->warning('ARP: scanner failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => $e->getMessage(),
            ], $e->getCode() >= 400 && $e->getCode() <= 599 ? (int) $e->getCode() : 503);
        }

        // Full Scan requires at least one enabled configured subnet. With none,
        // stop before syncing so no GetComputerSpecsJobs are dispatched and no
        // computer scan_status is mutated. This is distinct from "subnets
        // configured but the scanner host is unreachable" (handled by the try
        // block above, which only short-circuits on an exception), where
        // discovery still proceeds against the configured subnets.
        if ($result['no_targets'] ?? false) {
            return response()->json($result, 422);
        }

        $this->syncArpEntries->execute($result['entries'], $result['scan_scope'] ?? []);

        return response()->json($result);
    }

    /***
     * Scan routed subnets.
     *
     * For scanning all configured subnets:
     * POST /api/arp/scan with {}
     *
     * For scanning one subnet:
     * POST /api/arp/scan with { "subnet": "192.168.10.X" }
     *
     * The backend will verify the subnet exists in the configured list,
     * retrieve its configured MAX host from DB, and scan only that range.
     * Reuses RoutedSubnetDiscoverer to avoid logic duplication.
     */
    public function scan(Request $request): JsonResponse
    {
        $subnet = $request->filled('subnet') ? trim($request->string('subnet')) : null;

        // If a specific subnet is requested, verify it exists in configured list
        if ($subnet) {
            // Use the discoverer to normalize the subnet (same logic across the app)
            $normalized = $this->discoverer->normalizeSubnet($subnet);

            // Find the configured subnet with matching normalized value
            $routedSubnet = RoutedSubnet::get()
                ->first(fn (RoutedSubnet $rs) => $this->discoverer->normalizeSubnet($rs->subnet) === $normalized);

            if (! $routedSubnet) {
                return response()->json([
                    'message' => "Subnet [{$subnet}] is not configured in the routed subnets.",
                ], 422);
            }

            $maxHost = (int) $routedSubnet->max_host;

            // Use the discoverer to scan just this one subnet (reuses same logic)
            $ssh = $this->discoverer->connect();

            try {
                $entries = $this->discoverer->discoverSubnet($ssh, $normalized, $maxHost);

                $scanScope = [
                    'type' => 'subnet',
                    'subnets' => [$normalized],
                    'ranges' => [[
                        'subnet' => $normalized,
                        'max_host' => $maxHost,
                    ]],
                ];

                // Sync the entries (mark computers as pending, dispatch jobs, etc.)
                $this->syncArpEntries->execute($entries, $scanScope);

                return response()->json([
                    'entries' => $entries,
                    'ran_at' => now()->format('Y-m-d H:i:s'),
                    'source' => 'routed-subnet-scan',
                    'scan_scope' => $scanScope,
                ]);
            } catch (Exception $e) {
                logger()->warning('ARP: subnet scan failed', [
                    'subnet' => $subnet,
                    'error' => $e->getMessage(),
                ]);

                return response()->json([
                    'message' => $e->getMessage(),
                ], $e->getCode() >= 400 && $e->getCode() <= 599 ? (int) $e->getCode() : 503);
            }
        }

        // Scan all configured subnets (existing behavior)
        try {
            $result = $this->fetchArpTable->execute();

            // Guardrail: nothing to scan without at least one enabled configured
            // subnet. Stop before syncing so no jobs are dispatched and no
            // computer scan_status is mutated.
            if ($result['no_targets'] ?? false) {
                return response()->json($result, 422);
            }

            $this->syncArpEntries->execute($result['entries'], $result['scan_scope'] ?? []);

            return response()->json($result);
        } catch (Exception $e) {
            logger()->warning('ARP: full scan failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => $e->getMessage(),
            ], $e->getCode() >= 400 ? $e->getCode() : 503);
        }
    }

    /**
     * Request cancellation of the current ARP scan.
     *
     * This endpoint sets a flag indicating that the scan should stop.
     * Note: Due to SSH connection constraints, the actual termination may take
     * a few seconds as the PowerShell script must reach a checkpoint to detect
     * the cancellation flag.
     */
    public function cancel(): JsonResponse
    {
        $scanId = request()->header('X-Scan-ID');

        if (! $scanId) {
            return response()->json([
                'message' => 'No active scan to cancel.',
            ], 400);
        }

        // Set a cache flag indicating this scan should stop
        cache()->put("arp_scan_cancel:{$scanId}", true, 300); // 5-minute expiry

        return response()->json([
            'message' => 'Scan cancellation requested. The scan will stop shortly.',
        ]);
    }
}
