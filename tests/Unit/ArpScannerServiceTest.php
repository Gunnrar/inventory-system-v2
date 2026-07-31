<?php

namespace Tests\Unit;

use App\Services\ArpScannerService;
use Tests\TestCase;

class ArpScannerServiceTest extends TestCase
{
    private ArpScannerService $scanner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->scanner = new ArpScannerService;
    }

    private function getMockArpOutput(): string
    {
        return <<<'EOT'

Interface: 192.168.150.203 --- 0x2
  Internet Address      Physical Address      Type
  192.168.150.1         00-11-22-33-44-55     dynamic
  192.168.150.50        00-11-22-33-44-66     dynamic
  192.168.150.255       ff-ff-ff-ff-ff-ff     static

Interface: 172.20.144.1 --- 0xe
  Internet Address      Physical Address      Type
  172.20.144.2          00-15-5d-00-01-02     dynamic
  172.20.144.255        ff-ff-ff-ff-ff-ff     static
EOT;
    }

    public function test_parses_all_entries_when_no_interface_is_targeted(): void
    {
        $rawOutput = $this->getMockArpOutput();
        $entries = $this->scanner->parseArpEntries($rawOutput, null);

        // Expected entries (excluding multicast/broadcast):
        // 192.168.150.1, 192.168.150.50, and 172.20.144.2
        $this->assertCount(3, $entries);

        $this->assertEquals('192.168.150.1', $entries[0]['ip_address']);
        $this->assertEquals('00:11:22:33:44:55', $entries[0]['mac_address']);

        $this->assertEquals('192.168.150.50', $entries[1]['ip_address']);
        $this->assertEquals('00:11:22:33:44:66', $entries[1]['mac_address']);

        $this->assertEquals('172.20.144.2', $entries[2]['ip_address']);
        $this->assertEquals('00:15:5d:00:01:02', $entries[2]['mac_address']);
    }

    public function test_parses_only_targeted_interface_entries(): void
    {
        $rawOutput = $this->getMockArpOutput();

        // Target the 192.168.150.203 interface
        $entries = $this->scanner->parseArpEntries($rawOutput, '192.168.150.203');

        $this->assertCount(2, $entries);
        $this->assertEquals('192.168.150.1', $entries[0]['ip_address']);
        $this->assertEquals('192.168.150.50', $entries[1]['ip_address']);

        // Target the 172.20.144.1 interface
        $entries = $this->scanner->parseArpEntries($rawOutput, '172.20.144.1');

        $this->assertCount(1, $entries);
        $this->assertEquals('172.20.144.2', $entries[0]['ip_address']);
    }

    public function test_returns_empty_when_target_interface_does_not_exist(): void
    {
        $rawOutput = $this->getMockArpOutput();

        // Target an IP that does not exist in the interface list
        $entries = $this->scanner->parseArpEntries($rawOutput, '10.0.0.1');

        $this->assertEmpty($entries);
    }
}
