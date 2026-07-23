param(
    [string]$ServerUrl = "",
    [string]$Token = ""
)

# Determine server URL
if ([string]::IsNullOrWhiteSpace($ServerUrl)) {
    if ($env:GA_INVENTORY_SERVER) {
        $ServerUrl = $env:GA_INVENTORY_SERVER
    }
    else {
        $ServerUrl = "http://localhost:8000"
    }
}

Write-Host "Server URL: $ServerUrl" -ForegroundColor Cyan

# Get the primary network adapter
$adapter = Get-NetAdapter |
    Where-Object {
        $_.Status -eq 'Up' -and
        $_.InterfaceDescription -notlike "*Virtual*" -and
        $_.InterfaceDescription -notlike "*WSL*" -and
        $_.InterfaceDescription -notlike "*Docker*" -and
        $_.InterfaceDescription -notlike "*VPN*"
    } |
    Select-Object -First 1

$macAddress = if ($adapter) {
    $adapter.MacAddress
} else {
    "N/A"
}

$ipAddress = if ($adapter) {
    Get-NetIPAddress -AddressFamily IPv4 |
        Where-Object {
            $_.InterfaceIndex -eq $adapter.ifIndex -and
            $_.IPAddress -notlike "127.*"
        } |
        Select-Object -First 1 -ExpandProperty IPAddress
} else {
    $null
}

# Build inventory object
$Inventory = [PSCustomObject]@{
    Computer = Get-CimInstance Win32_ComputerSystem |
        Select-Object Name

    Motherboard = Get-CimInstance Win32_BaseBoard |
        Select-Object Product

    CPU = Get-CimInstance Win32_Processor |
        Select-Object Name

    RAM = Get-CimInstance Win32_PhysicalMemory |
        Select-Object @{
            Name = "CapacityGB"
            Expression = { [math]::Round($_.Capacity / 1GB, 2) }
        },
        Speed,
        ConfiguredClockSpeed

    Storage = Get-CimInstance Win32_DiskDrive |
        Select-Object Model,
        @{
            Name = "SizeGB"
            Expression = { [math]::Round($_.Size / 1GB, 2) }
        }

    GPU = Get-CimInstance Win32_VideoController |
        Select-Object Name

    Network = [PSCustomObject]@{
        IPAddress = $ipAddress
        MAC = $macAddress
    }
}

# Convert to JSON
$jsonBody = $Inventory | ConvertTo-Json -Depth 6

# Display JSON locally
Write-Host ""
Write-Host "Collected Hardware Information:" -ForegroundColor Cyan
Write-Host $jsonBody

# Upload to Laravel
$uri = "$ServerUrl/api/computer-specs"

$headers = @{
    "Content-Type"    = "application/json"
    "Accept"          = "application/json"
    "X-Computer-Name" = $env:COMPUTERNAME
}

if ($Token) {
    $headers["Authorization"] = "Bearer $Token"
}

Write-Host ""
Write-Host "Sending inventory to $uri ..." -ForegroundColor Yellow

try {
    $response = Invoke-RestMethod `
        -Uri $uri `
        -Method POST `
        -Headers $headers `
        -Body $jsonBody `
        -TimeoutSec 15

    Write-Host ""
    Write-Host "SUCCESS: Inventory uploaded." -ForegroundColor Green

    if ($response.computer_name) {
        Write-Host "Computer: $($response.computer_name)" -ForegroundColor Green
    }

    if ($response.ip_address) {
        Write-Host "IP Address: $($response.ip_address)" -ForegroundColor Green
    }
}
catch {
    Write-Host ""
    Write-Host "FAILED: $($_.Exception.Message)" -ForegroundColor Red

    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $errorBody = $reader.ReadToEnd()
        Write-Host $errorBody -ForegroundColor Red
    }

    exit 1
}