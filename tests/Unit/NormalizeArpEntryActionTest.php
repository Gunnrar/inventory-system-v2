<?php

namespace Tests\Unit;

use App\Actions\Arp\NormalizeArpEntryAction;
use Tests\TestCase;

class NormalizeArpEntryActionTest extends TestCase
{
    private NormalizeArpEntryAction $action;

    protected function setUp(): void
    {
        parent::setUp();
        $this->action = new NormalizeArpEntryAction;
    }

    public function test_returns_normalized_entry_when_valid(): void
    {
        $result = $this->action->execute([
            'ip_address' => '192.168.150.1',
            'mac_address' => '00-11-22-33-44-55',
        ]);

        $this->assertSame('192.168.150.1', $result['ip']);
        $this->assertSame('00:11:22:33:44:55', $result['mac']);
    }

    public function test_requires_mac_by_default(): void
    {
        $result = $this->action->execute([
            'ip_address' => '192.168.150.1',
            'mac_address' => '',
        ]);

        $this->assertNull($result);
    }

    public function test_allows_missing_mac_when_require_mac_is_false(): void
    {
        $result = $this->action->execute([
            'ip_address' => '192.168.10.5',
            'mac_address' => '',
        ], false);

        $this->assertSame('192.168.10.5', $result['ip']);
        $this->assertSame('', $result['mac']);
    }

    public function test_rejects_empty_ip_even_when_mac_not_required(): void
    {
        $result = $this->action->execute([
            'ip_address' => '',
            'mac_address' => '',
        ], false);

        $this->assertNull($result);
    }

    public function test_rejects_broadcast_mac(): void
    {
        $result = $this->action->execute([
            'ip_address' => '192.168.150.255',
            'mac_address' => 'ff-ff-ff-ff-ff-ff',
        ]);

        $this->assertNull($result);
    }

    public function test_rejects_multicast_mac(): void
    {
        $result = $this->action->execute([
            'ip_address' => '224.0.0.1',
            'mac_address' => '01:00:5e:00:00:01',
        ]);

        $this->assertNull($result);
    }
}
