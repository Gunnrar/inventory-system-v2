<#
.SYNOPSIS
    Inventory Collector — gathers computer hardware specs and sends them to the GA Inventory System website.
.DESCRIPTION
    Run this script on any Windows PC on the network to register its hardware
    specifications in the central inventory system. The script collects CPU, RAM,
    storage, GPU, motherboard, and network info then POSTs it to the website.
.PARAMETER ServerUrl
    The URL of the GA Inventory System website (default: http://YOUR_SERVER_IP:8000).
.PARAMETER Token
    Optional Bearer token if the website requires authentication.
.EXAMPLE
    .\inventory_collector.ps1 -ServerUrl "http://192.168.1.100:8000"
#>

param(
    [string]$ServerUrl = "",

    [string]$Token = ""
)
# Automatically determine the server URL if not provided.
if ([string]::IsNullOrWhiteSpace($ServerUrl)) {

    # If an environment variable is defined, use it.
    if ($env:GA_INVENTORY_SERVER) {
        $ServerUrl = $env:GA_INVENTORY_SERVER
    }
    else {
        # Fallback for local development
        $ServerUrl = "http://localhost:8000"
    }
}

Write-Host "Server URL: $ServerUrl" -ForegroundColor Cyan
# ---------- Gather Hardware Specifications ----------
Write-Host "Gathering hardware specifications..." -ForegroundColor Cyan

$ComputerName = $env:COMPUTERNAME

# CPU
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$cpuName = $cpu.Name
$cpuCores = $cpu.NumberOfCores
$cpuThreads = $cpu.NumberOfLogicalProcessors

# RAM sticks
$ramSticks = Get-CimInstance Win32_PhysicalMemory | ForEach-Object {
    [PSCustomObject]@{
        CapacityGB = [math]::Round($_.Capacity / 1GB, 2)
        Speed      = $_.Speed
        Manufacturer = $_.Manufacturer
        PartNumber = $_.PartNumber
    }
}
$ramTotal = ($ramSticks | Measure-Object -Property CapacityGB -Sum).Sum

# Storage drives
$drives = Get-CimInstance Win32_DiskDrive | ForEach-Object {
    [PSCustomObject]@{
        Model  = $_.Model
        SizeGB = [math]::Round($_.Size / 1GB, 2)
    }
}
$storageTotal = ($drives | Measure-Object -Property SizeGB -Sum).Sum

# GPU(s)
$gpus = Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name

# Motherboard
$motherboard = Get-CimInstance Win32_BaseBoard | Select-Object -First 1

# Operating System
$os = Get-CimInstance Win32_OperatingSystem | Select-Object -First 1

# Network (primary IP and MAC)
# Network (primary IP and MAC)
$adapter = Get-NetAdapter |
    Where-Object {
        $_.Status -eq 'Up' -and
        $_.InterfaceDescription -notlike "*Virtual*" -and
        $_.InterfaceDescription -notlike "*WSL*" -and
        $_.InterfaceDescription -notlike "*Docker*" -and
        $_.InterfaceDescription -notlike "*VPN*"
    } |
    Select-Object -First 1

$macAddress = if ($adapter) { $adapter.MacAddress } else { "N/A" }

$ipAddress = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
        $_.InterfaceIndex -eq $adapter.ifIndex -and
        $_.IPAddress -notlike "127.*"
    } |
    Select-Object -First 1 -ExpandProperty IPAddress
# ---------- Build JSON Payload ----------
$payload = [PSCustomObject]@{
    Computer = [PSCustomObject]@{
        Name = $ComputerName
        UUID = (Get-CimInstance Win32_ComputerSystemProduct).UUID
        User = "$env:USERDOMAIN\$env:USERNAME"
    }
    Motherboard = [PSCustomObject]@{
        Product  = $motherboard.Product
        Serial   = $motherboard.SerialNumber
    }
    CPU = [PSCustomObject]@{
        Name     = $cpuName
        Cores    = $cpuCores
        Threads  = $cpuThreads
    }
    RAM = $ramSticks
    Storage = $drives
    GPU = @($gpus)
    OperatingSystem = [PSCustomObject]@{
        Name    = $os.Caption
        Version = $os.Version
        Build   = $os.BuildNumber
    }
    Network = [PSCustomObject]@{
        IPAddress = $ipAddress
        MAC  = $macAddress
    }
}

$jsonBody = $payload | ConvertTo-Json -Depth 6

# ---------- Send to Website ----------
$uri = "$ServerUrl/api/computer-specs"
$headers = @{
    "Content-Type"   = "application/json"
    "Accept"         = "application/json"
    "X-Computer-Name" = $ComputerName
}
if ($Token) {
    $headers["Authorization"] = "Bearer $Token"
}

Write-Host "Sending inventory to $uri ..." -ForegroundColor Yellow

try {
    $response = Invoke-RestMethod -Uri $uri -Method POST -Headers $headers -Body $jsonBody -TimeoutSec 15
    Write-Host "SUCCESS: Inventory submitted for '$ComputerName' ($ipAddress)" -ForegroundColor Green
    Write-Host "Saved as: $($response.computer_name) | $($response.ip_address)" -ForegroundColor Green
} catch {
    Write-Host "FAILED: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
        $errorBody = $reader.ReadToEnd()
        Write-Host "Response: $errorBody" -ForegroundColor Red
    }
    exit 1
}