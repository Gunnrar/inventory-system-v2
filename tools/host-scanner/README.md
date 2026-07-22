# Windows Host Scanner

This service runs **on the Windows host**, not in Docker or WSL. Laravel calls it at `http://host.docker.internal:8787/arp` by default, so the returned ARP table represents the Windows host's local network.

In an elevated PowerShell window, reserve the HTTP URL and allow only private Docker networks through the Windows Firewall:

```powershell
netsh http add urlacl url=http://+:8787/ user="$env:USERDOMAIN\$env:USERNAME"
New-NetFirewallRule -DisplayName 'GA Host Scanner (Docker only)' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8787 -RemoteAddress 172.16.0.0/12,192.168.0.0/16
```

Start the service with a token (required):

```powershell
$env:ARP_SCANNER_TOKEN = 'replace-with-a-long-random-value'
.\HostScanner.ps1 -Port 8787
```

Set the same values in the Laravel container:

```env
ARP_SCANNER_URL=http://host.docker.internal:8787
ARP_SCANNER_TOKEN=replace-with-a-long-random-value
```

The `/arp` endpoint returns `raw_output` for the current UI and normalized `entries` for future ping and inventory agent endpoints. Additional endpoints can be added to `HostScanner.ps1`, and Laravel can consume them through the same host scanner configuration. The token is required because the service is exposed through Docker's host gateway rather than only through the Windows loopback interface.