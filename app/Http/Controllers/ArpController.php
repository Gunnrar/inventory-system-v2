<?php

namespace App\Http\Controllers;

use App\Services\HostScannerService;
use Illuminate\Http\JsonResponse;

class ArpController extends Controller
{
    public function __construct(protected HostScannerService $hostScannerService)
    {
    }

    /** Proxy ARP data collected by the scanner service. */
    public function index(): JsonResponse
    {
        $result = $this->hostScannerService->getARP();

        if (isset($result['error'])) {
            return response()->json([
                'message' => $result['error'],
            ], 503);
        }

        return response()->json($result);
    }
}
