<?php

namespace App\Http\Controllers;

use App\Services\HostScannerService;
use Illuminate\Http\JsonResponse;

class ComputerSpecsController extends Controller
{
    public function __construct(protected HostScannerService $hostScannerService)
    {
    }

    /**
     * Execute computer specs scanner and return output payload.
     */
    public function index(): JsonResponse
    {
        $result = $this->hostScannerService->getComputerSpecs();

        if (isset($result['error'])) {
            return response()->json([
                'message' => $result['error'],
            ], 503);
        }

        return response()->json($result);
    }
}
