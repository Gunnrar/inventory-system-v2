# Windows Host Scanner

This service runs **on the Windows host**, not in Docker or WSL. Laravel calls it at `http://host.docker.internal:8787/arp` by default, so the ARP table represents the host LAN.

In an elevated PowerShell window, reserve the HTTP URL and allow only private Docker networks through Windows Firewall:

```powershell
netsh http add urlacl url=http://+:8787/ user="$env:USERDOMAIN\$env:USERNAME"
New-NetFirewallRule -DisplayName 'GA Host Scanner (Docker only)' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8787 -RemoteAddress 172.16.0.0/12,192.168.0.0/16
```

Start the service with a token (required):

```powershell
$env:ARP_SCANNER_TOKEN = 'replace-with-a-long-random-value'
.\HostScanner.ps1 -Port 8787
```

Set the same values for the Laravel container:

```env
ARP_SCANNER_URL=http://host.docker.internal:8787
ARP_SCANNER_TOKEN=replace-with-a-long-random-value
```

The `/arp` response includes `raw_output` for the current UI and normalized `entries` for future ping and inventory-agent endpoints. Add those endpoints to `HostScanner.ps1`; Laravel can then consume them through the same host-scanner configuration. The token is required because Docker needs the listener reachable through its host gateway rather than Windows loopback.
