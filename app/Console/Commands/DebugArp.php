<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;

class DebugArp extends Command
{
    protected $signature = 'debug:arp';

    protected $description = 'Diagnose why WSL->Windows ARP interop is failing';

    public function handle()
    {
        $this->info('--- Environment ---');
        $this->line('PHP_OS_FAMILY: '.PHP_OS_FAMILY);
        $this->line('WSL_INTEROP: '.(getenv('WSL_INTEROP') ?: '(not set)'));
        $this->line('WSL_DISTRO_NAME: '.(getenv('WSL_DISTRO_NAME') ?: '(not set)'));
        $this->line('PATH: '.(getenv('PATH') ?: '(not set)'));
        $this->line('whoami: '.trim(shell_exec('whoami') ?? '(shell_exec disabled?)'));

        if (File::exists('/proc/version')) {
            $this->line('/proc/version: '.trim(File::get('/proc/version')));
        }

        $this->info('--- Attempt 1: powershell.exe arp -a ---');
        $this->tryRun([
            'powershell.exe', '-ExecutionPolicy', 'Bypass', '-Command', 'arp -a',
        ]);

        $this->info('--- Attempt 2: cmd.exe /c arp -a ---');
        $this->tryRun(['cmd.exe', '/c', 'arp -a']);

        $this->info('--- Attempt 3: full path powershell.exe ---');
        $this->tryRun([
            '/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',
            '-ExecutionPolicy', 'Bypass', '-Command', 'arp -a',
        ]);

        return 0;
    }

    protected function tryRun(array $command)
    {
        try {
            $start = microtime(true);
            $process = Process::timeout(15)->run($command);
            $elapsed = round(microtime(true) - $start, 2);

            $this->line('exit code: '.$process->exitCode());
            $this->line('elapsed: '.$elapsed.'s');
            $this->line('stdout: '.substr($process->output(), 0, 500));
            $this->line('stderr: '.substr($process->errorOutput(), 0, 500));
        } catch (\Throwable $e) {
            $this->error('Exception: '.$e->getMessage());
        }

        $this->newLine();
    }
}
