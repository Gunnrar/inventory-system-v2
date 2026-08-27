<?php

namespace App\Jobs;

use App\Actions\Computer\SaveComputerSpecs;
use App\Models\Computer;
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
     *
     * Scan failures are frequently transient (machine asleep, WMI/CIM call
     * timing out, PowerShell not responding on that attempt), so retry a few
     * times before permanently marking the computer as failed.
     */
    public int $tries = 3;

    /**
     * Seconds to wait before retrying after a failure. Escalating so the
     * first retry is quick and later ones give a sleeping machine more time.
     */
    public array $backoff = [30, 60];

    public function __construct(
        public readonly string $ipAddress,
        public readonly string $macAddress,
    ) {}

    /**
     * Get the display name of the queued job for easy database inspection.
     */
    public function displayName(): string
    {
        return "{$this->ipAddress} ({$this->macAddress}) - GetComputerSpecsJob";
    }

    /**
     * Unique ID so overlapping ARP runs don't stack duplicate scans
     * for the same host while one is already queued/running. Falls back
     * to the IP address when no MAC is available (e.g. routed-subnet
     * discovery where MAC resolution via NetBIOS failed).
     */
    public function uniqueId(): string
    {
        return $this->macAddress !== '' ? $this->macAddress : $this->ipAddress;
    }

    public function handle(SaveComputerSpecs $action): void
    {
        if (! filter_var($this->ipAddress, FILTER_VALIDATE_IP)) {
            Log::warning('GetComputerSpecsJob: invalid IP address, skipping scan.', [
                'ip_address' => $this->ipAddress,
                'mac_address' => $this->macAddress,
            ]);

            return;
        }

        try {
            // Empty credentials are intentional: ComputerSpecService::getSpecs() automatically falls
            // back to iterating the configured COMPUTER_PASSWORDS when credentials are not supplied.
            $action->handle($this->ipAddress, '', '');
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

        // Mark the computer as failed so the dashboard shows a red indicator
        $computer = Computer::where('mac_address', $this->macAddress)->first()
            ?? Computer::where('ip_address', $this->ipAddress)->first();

        if (! $computer) {
            return;
        }

        if (in_array($computer->scan_status, ['not_a_computer', 'excluded'], true)) {
            return;
        }

        $computer->update(['scan_status' => 'failed']);
    }
}
