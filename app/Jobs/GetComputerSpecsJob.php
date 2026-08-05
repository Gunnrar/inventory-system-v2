<?php

namespace App\Jobs;

use App\Services\ComputerSpecService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class GetComputerSpecsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Number of times the job may be attempted before being marked failed.
     */
    public int $tries = 3;

    /**
     * Seconds to wait before retrying after a failure.
     */
    public int $backoff = 30;

    public function __construct(
        public readonly string $ipAddress,
        public readonly string $macAddress,
    ) {}

    /**
     * Unique ID so overlapping ARP runs don't stack duplicate scans
     * for the same host while one is already queued/running.
     */
    public function uniqueId(): string
    {
        return $this->macAddress;
    }

    public function handle(ComputerSpecService $computerSpecService): void
    {
        if (! filter_var($this->ipAddress, FILTER_VALIDATE_IP)) {
            Log::warning('GetComputerSpecsJob: invalid IP address, skipping scan.', [
                'ip_address' => $this->ipAddress,
                'mac_address' => $this->macAddress,
            ]);

            return;
        }

        $username = config('services.computer_scan.username');
        $password = config('services.computer_scan.password');

        if (blank($username) || blank($password)) {
            Log::warning('GetComputerSpecsJob: missing computer_scan credentials, skipping.', [
                'ip_address' => $this->ipAddress,
                'mac_address' => $this->macAddress,
            ]);

            return;
        }

        try {
            $computerSpecService->scanRemoteHost($this->ipAddress, $username, $password);
        } catch (Throwable $e) {
            Log::warning('GetComputerSpecsJob: scan attempt failed.', [
                'ip_address' => $this->ipAddress,
                'mac_address' => $this->macAddress,
                'attempt' => $this->attempts(),
                'error' => $e->getMessage(),
            ]);

            // Let Laravel's retry/backoff mechanism handle re-queueing.
            throw $e;
        }
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('GetComputerSpecsJob: permanently failed after retries.', [
            'ip_address' => $this->ipAddress,
            'mac_address' => $this->macAddress,
            'error' => $exception?->getMessage(),
        ]);
    }
}
