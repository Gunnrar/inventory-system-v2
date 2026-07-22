$Inventory = [PSCustomObject]@{
    Computer = Get-CimInstance Win32_ComputerSystem |
    Select-Object Name

    Motherboard = Get-CimInstance Win32_BaseBoard |
    Select-Object Product

    CPU = Get-CimInstance Win32_Processor |
    Select-Object Name

    RAM = Get-CimInstance Win32_PhysicalMemory |
    Select-Object @{
        Name="CapacityGB"
        Expression={[math]::Round($_.Capacity/1GB,2)}
    },
    Speed,
    ConfiguredClockSpeed

    Storage = Get-CimInstance Win32_DiskDrive |
    Select-Object Model,
    @{
        Name="SizeGB"
        Expression={[math]::Round($_.Size/1GB,2)}
    }

    GPU = Get-CimInstance Win32_VideoController |
    Select-Object Name
}

$Inventory | ConvertTo-Json -Depth 6