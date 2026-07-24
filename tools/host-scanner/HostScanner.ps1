param(
    [int]$Port = 8787,
    [string]$Token = $env:ARP_SCANNER_TOKEN
)

if ([string]::IsNullOrWhiteSpace($Token)) {
    throw 'Set ARP_SCANNER_TOKEN before starting the host scanner.'
}

$listener = [System.Net.HttpListener]::new()
# Docker containers reach the Windows host over its Docker gateway, not 127.0.0.1.
# Use the accompanying firewall rule to restrict this port to Docker's private networks.
$listener.Prefixes.Add("http://+:$Port/")
$listener.Start()

function Send-JsonResponse($Context, [int]$StatusCode, $Body) {
    $json = $Body | ConvertTo-Json -Depth 6  #bcomes json string
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $Context.Response.StatusCode = $StatusCode
    $Context.Response.ContentType = 'application/json; charset=utf-8'
    $Context.Response.ContentLength64 = $bytes.Length
    
    $Context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Context.Response.Close()
}

function Get-ArpSnapshot {
    $rawOutput = (& arp -a 2>&1 | Out-String).TrimEnd()
    $entries = foreach ($line in ($rawOutput -split "`r?`n")) {
        if ($line -match '^\s*(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+(?<mac>[0-9a-f]{2}(?:-[0-9a-f]{2}){5})\s+(?<type>\S+)\s*$') {
            [pscustomobject]@{
                ip_address = $Matches.ip
                mac_address = $Matches.mac
                type = $Matches.type
            }
        }
    }

    return [pscustomobject]@{
        scanned_at = (Get-Date).ToUniversalTime().ToString('o')
        raw_output = $rawOutput
        entries = @($entries)
    }
}

function Get-ComputerSpecsSnapshot {
    $mac = (Get-CimInstance Win32_NetworkAdapterConfiguration | Where-Object { $_.IPEnabled -eq $true } | Select-Object -First 1).MacAddress
    $ip = (Get-CimInstance Win32_NetworkAdapterConfiguration | Where-Object { $_.IPEnabled -eq $true } | Select-Object -First 1).IPAddress
    return [PSCustomObject]@{
        Computer = Get-CimInstance Win32_ComputerSystem | Select-Object Name
        Motherboard = Get-CimInstance Win32_BaseBoard | Select-Object Product
        CPU = Get-CimInstance Win32_Processor | Select-Object Name
        RAM = Get-CimInstance Win32_PhysicalMemory | Select-Object @{
            Name="CapacityGB"
            Expression={[math]::Round($_.Capacity/1GB,2)}
        }, Speed, ConfiguredClockSpeed
        Storage = Get-CimInstance Win32_DiskDrive | Select-Object Model, @{
            Name="SizeGB"
            Expression={[math]::Round($_.Size/1GB,2)}
        }
        GPU = Get-CimInstance Win32_VideoController | Select-Object Name
        Network = [PSCustomObject]@{
            IPAddress = if ($ip) { $ip[0] } else { $null }
            MAC = if ($mac) { $mac } else { "N/A" }
        }
    }
}

Write-Host "Host scanner listening on port $Port. Press Ctrl+C to stop."
while ($listener.IsListening) {
    $context = $listener.GetContext()
    try {
        if ($Token -and $context.Request.Headers['Authorization'] -ne "Bearer $Token") {
            Send-JsonResponse $context 401 @{ message = 'Unauthorized' }
            continue
        }

        switch ($context.Request.Url.AbsolutePath) {
            '/health' { Send-JsonResponse $context 200 @{ status = 'ok' } }
            '/arp' { Send-JsonResponse $context 200 (Get-ArpSnapshot) }
            '/specs' { Send-JsonResponse $context 200 (Get-ComputerSpecsSnapshot) }
            '/computer/specs' { Send-JsonResponse $context 200 (Get-ComputerSpecsSnapshot) }
            default { Send-JsonResponse $context 404 @{ message = 'Not found' } }
        }
    } catch {
        Send-JsonResponse $context 500 @{ message = 'Host scanner error'; detail = $_.Exception.Message }
    }
}
