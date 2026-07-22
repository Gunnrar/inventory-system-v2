<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Http;

class ArpController extends Controller
{
    /** Proxy ARP data collected by the Windows host scanner service. */
    public function index(): JsonResponse
    {
        $request = Http::acceptJson()->timeout(10);
        $token = config('services.host_scanner.token');

        if ($token) {
            $request = $request->withToken($token);
        }

        try {
            $response = $request->get(config('services.host_scanner.url').'/arp');

            if ($response->successful()) {
                return response()->json([
                    'output' => $response->json('raw_output', 'No ARP entries found.'),
                    'entries' => $response->json('entries', []),
                    'ran_at' => $response->json('scanned_at'),
                ]);
            }

            return response()->json([
                'message' => 'The Windows host scanner could not retrieve the ARP table.',
            ], 503);
        } catch (\Throwable) {
            return response()->json([
                'message' => 'The Windows host scanner is unavailable. Start the PowerShell scanner service and check ARP_SCANNER_URL.',
            ], 503);
        }
    }
}
