<?php

namespace App\Services\Arp;

class ArpOutputParser
{
    public function parse(string $rawOutput, ?string $targetInterface = null): array
    {
        $targetInterface = $targetInterface ? trim($targetInterface) : null;
        $entries = [];
        $currentInterface = null;

        foreach (explode("\n", $rawOutput) as $line) {
            $line = trim($line);

            // Detect interface section headers, e.g.:
            // Interface: 192.168.150.203 --- 0x2
            if ($interfaceIp = $this->matchInterfaceHeader($line)) {
                $currentInterface = $interfaceIp;

                continue;
            }

            // If a target interface is specified and we are currently parsing a different interface section, skip lines
            if ($this->shouldSkipSection($targetInterface, $currentInterface)) {
                continue;
            }

            if ($entry = $this->matchEntryLine($line)) {
                $entries[] = $entry;

            }
        }

        return $entries;
    }

    protected function matchInterfaceHeader(string $line): ?string
    {
        if (preg_match('/Interface:\s*(?<interface_ip>\d{1,3}(?:\.\d{1,3}){3})/i', $line, $matches)) {
            return $matches['interface_ip'];
        }

        return null;
    }

    protected function shouldSkipSection(?string $targetInterface, ?string $currentInterface): bool
    {
        return $targetInterface !== null
            && $currentInterface !== null
            && $currentInterface !== $targetInterface;
    }

    protected function matchEntryLine(string $line): ?array
    {
        if (! preg_match(
            '/^(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+(?<mac>[0-9a-fA-F]{2}(?:[-:][0-9a-fA-F]{2}){5})\s+(?<type>\S+)/',
            $line,
            $matches
        )) {
            return null;
        }

        $mac = str_replace('-', ':', strtolower($matches['mac']));

        if ($this->isIgnoredMac($mac)) {
            return null;
        }

        return [
            'ip_address' => $matches['ip'],
            'mac_address' => $mac,
            'type' => strtolower($matches['type']),
        ];
    }

    protected function isIgnoredMac(string $mac): bool
    {
        return $mac === 'ff:ff:ff:ff:ff:ff' || str_starts_with($mac, '01:00:5e');
    }
}
