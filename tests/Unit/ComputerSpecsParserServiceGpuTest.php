<?php

namespace Tests\Unit;

use App\Services\ComputerSpecParserService;
use Tests\TestCase;

class ComputerSpecsParserServiceGpuTest extends TestCase
{
    private ComputerSpecParserService $parser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->parser = new ComputerSpecParserService;
    }

    public function test_prefers_discrete_gpu_over_integrated(): void
    {
        $parsed = $this->parser->parse([
            'GPU' => [
                ['Name' => 'Intel(R) UHD Graphics 630'],
                ['Name' => 'NVIDIA GeForce RTX 3060'],
            ],
        ]);

        $this->assertEquals('NVIDIA GeForce RTX 3060, Intel(R) UHD Graphics 630', $parsed['gpu_name']);
    }

    public function test_prefers_amd_discrete_over_apu_integrated(): void
    {
        $parsed = $this->parser->parse([
            'GPU' => [
                ['Name' => 'AMD Radeon(TM) Vega 8 Graphics'],
                ['Name' => 'AMD Radeon RX 6600 XT'],
            ],
        ]);

        $this->assertEquals('AMD Radeon RX 6600 XT, AMD Radeon(TM) Vega 8 Graphics', $parsed['gpu_name']);
    }

    public function test_keeps_single_integrated_gpu_when_no_discrete_exists(): void
    {
        $parsed = $this->parser->parse([
            'GPU' => [
                ['Name' => 'Intel(R) UHD Graphics 630'],
            ],
        ]);

        $this->assertEquals('Intel(R) UHD Graphics 630', $parsed['gpu_name']);
    }

    public function test_keeps_virtual_and_onboard_adapters_appended_last(): void
    {
        $parsed = $this->parser->parse([
            'GPU' => [
                ['Name' => 'VMware SVGA 3D'],
                ['Name' => 'NVIDIA GeForce GTX 1650'],
                ['Name' => 'Microsoft Corporation Basic Display Adapter'],
            ],
        ]);

        $this->assertEquals(
            'NVIDIA GeForce GTX 1650, VMware SVGA 3D, Microsoft Corporation Basic Display Adapter',
            $parsed['gpu_name'],
        );
    }
}
