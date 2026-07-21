import React, { useState, useEffect } from 'react';

export default function ComputerSpecs({ refreshTrigger, onUpdate }) {
    const [specs, setSpecs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [osFilter, setOsFilter] = useState('All');
    
    // UI Modals
    const [selectedSpec, setSelectedSpec] = useState(null);
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [isScriptOpen, setIsScriptOpen] = useState(false);
    const [modalTab, setModalTab] = useState('formatted');

    // Manual Upload State
    const [dragActive, setDragActive] = useState(false);
    const [uploadStatus, setUploadStatus] = useState({ type: '', message: '' });

    // Reset tab when modal opens
    useEffect(() => {
        if (selectedSpec) {
            setModalTab('formatted');
        }
    }, [selectedSpec]);

    const fetchSpecs = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/computer-specs');
            const data = await response.json();
            setSpecs(data);
        } catch (error) {
            console.error('Error fetching computer specs:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchSpecs();
    }, [refreshTrigger]);

    // Handle Drag & Drop
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const extractComputerName = (json, filename) => {
        const paths = [
            'Computer.Name', 'System.Name', 'Host.Name', 
            'computer_name', 'computerName', 'hostname', 
            'host_name', 'machine_name', 'machineName', 'name'
        ];
        
        const getNestedValue = (obj, path) => {
            if (!obj || typeof obj !== 'object') return null;
            const keys = Object.keys(obj);
            const flatMatch = keys.find(k => k.toLowerCase() === path.toLowerCase());
            if (flatMatch && typeof obj[flatMatch] === 'string') {
                return obj[flatMatch];
            }
            
            const parts = path.split('.');
            let current = obj;
            for (const part of parts) {
                if (!current || typeof current !== 'object') return null;
                const k = Object.keys(current).find(key => key.toLowerCase() === part.toLowerCase());
                if (!k) return null;
                current = current[k];
            }
            return current;
        };

        for (const path of paths) {
            const val = getNestedValue(json, path);
            if (val && typeof val === 'string' && val.toLowerCase() !== 'unknown' && val.toLowerCase() !== 'none') {
                return val;
            }
        }
        
        if (filename) {
            return filename.replace(/\.json$/i, '');
        }
        return 'Imported Spec';
    };

    const processFile = async (file) => {
        if (!file) return;
        if (file.type !== "application/json" && !file.name.endsWith('.json')) {
            setUploadStatus({ type: 'error', message: 'Only JSON files are supported.' });
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const json = JSON.parse(e.target.result);
                const compName = extractComputerName(json, file.name);

                setUploadStatus({ type: 'loading', message: `Importing specs for ${compName}...` });

                const response = await fetch('/api/computer-specs', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                        'X-File-Name': file.name
                    },
                    body: JSON.stringify(json)
                });

                if (response.ok || response.status === 217) {
                    setUploadStatus({ type: 'success', message: `Successfully imported specifications of ${compName}!` });
                    fetchSpecs();
                    if (onUpdate) onUpdate();
                    setTimeout(() => {
                        setIsUploadOpen(false);
                        setUploadStatus({ type: '', message: '' });
                    }, 1500);
                } else {
                    const errData = await response.json();
                    setUploadStatus({ type: 'error', message: errData.message || 'Failed to upload to database.' });
                }
            } catch (err) {
                setUploadStatus({ type: 'error', message: 'Malformed JSON file. Please check structure.' });
            }
        };
        reader.readAsText(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    };

    const handleFileInput = (e) => {
        if (e.target.files && e.target.files[0]) {
            processFile(e.target.files[0]);
        }
    };

    // Calculate lists for filtering
    const osTypes = ['All', ...new Set(specs.map(s => {
        if (!s.os_name) return 'Unknown';
        if (s.os_name.includes('Windows 11')) return 'Windows 11';
        if (s.os_name.includes('Windows 10')) return 'Windows 10';
        if (s.os_name.includes('Windows Server')) return 'Windows Server';
        if (s.os_name.includes('macOS')) return 'macOS';
        if (s.os_name.includes('Linux') || s.os_name.includes('Ubuntu')) return 'Linux';
        return s.os_name.split(' ')[0] || 'Unknown';
    }))];

    // Filter
    const filteredSpecs = specs.filter(spec => {
        const matchesSearch = 
            spec.computer_name.toLowerCase().includes(search.toLowerCase()) ||
            (spec.username && spec.username.toLowerCase().includes(search.toLowerCase())) ||
            (spec.cpu_name && spec.cpu_name.toLowerCase().includes(search.toLowerCase())) ||
            (spec.gpu_name && spec.gpu_name.toLowerCase().includes(search.toLowerCase())) ||
            (spec.os_name && spec.os_name.toLowerCase().includes(search.toLowerCase())) ||
            (spec.ip_address && spec.ip_address.includes(search)) ||
            (spec.mac_address && spec.mac_address.toLowerCase().includes(search.toLowerCase()));

        let matchesOS = true;
        if (osFilter !== 'All') {
            if (osFilter === 'Unknown') {
                matchesOS = !spec.os_name;
            } else {
                matchesOS = spec.os_name && spec.os_name.includes(osFilter);
            }
        }

        return matchesSearch && matchesOS;
    });

    // Summary calculations
    const totalComputers = specs.length;
    const avgRam = totalComputers > 0 
        ? Math.round(specs.reduce((acc, curr) => acc + (curr.ram_capacity || 0), 0) / totalComputers)
        : 0;
    const avgStorage = totalComputers > 0
        ? Math.round(specs.reduce((acc, curr) => acc + (curr.storage_capacity || 0), 0) / totalComputers)
        : 0;
    
    // Collector Script String
    const powershellScript = `# ====================================================================
# Inventory Collection Agent
# ====================================================================
# Configure the Receiver API Endpoint:
$ServerIP = "${window.location.hostname || '127.0.0.1'}"
$ReceiverUrl = "http://$($ServerIP):8000/api/computer-specs"

Write-Host "Collecting hardware specifications..." -ForegroundColor Cyan

# Gather raw specs
$computer = Get-CimInstance Win32_ComputerSystem
$product  = Get-CimInstance Win32_ComputerSystemProduct
$bios     = Get-CimInstance Win32_BIOS
$board    = Get-CimInstance Win32_BaseBoard
$cpu       = Get-CimInstance Win32_Processor
$memory    = Get-CimInstance Win32_PhysicalMemory
$disk      = Get-CimInstance Win32_DiskDrive
$gpu       = Get-CimInstance Win32_VideoController
$network   = Get-NetIPAddress -InterfaceAddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } | Select-Object -First 1
$mac       = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | Select-Object -ExpandProperty MacAddress -First 1
$os        = Get-CimInstance Win32_OperatingSystem

# Format memory slots
$memoryArray = @()
foreach ($mem in $memory) {
    $memoryArray += @{
        Manufacturer = $mem.Manufacturer
        PartNumber   = ($mem.PartNumber -replace '\\s+', '').Trim()
        CapacityGB   = [math]::Round($mem.Capacity / 1GB, 2)
        SpeedMHz     = $mem.Speed
        SerialNumber = $mem.SerialNumber.Trim()
    }
}

# Format storage drives
$diskArray = @()
foreach ($d in $disk) {
    $diskArray += @{
        Model        = $d.Model
        SerialNumber = $d.SerialNumber.Trim()
        SizeGB       = [math]::Round($d.Size / 1GB, 2)
        Interface    = $d.InterfaceType
    }
}

# Format GPU specs
$gpuArray = @()
foreach ($g in $gpu) {
    $gpuArray += @{
        Name          = $g.Name
        DriverVersion = $g.DriverVersion
    }
}

# Consolidate spec report
$info = @{
    Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Computer = @{
        Name         = $env:COMPUTERNAME
        Manufacturer = $computer.Manufacturer
        Model        = $computer.Model
        SerialNumber = $product.IdentifyingNumber
        UUID         = $product.UUID
        User         = $env:USERNAME
    }
    BIOS = @{
        Manufacturer = $bios.Manufacturer
        Version      = $bios.SMBIOSBIOSVersion
        SerialNumber = $bios.SerialNumber
    }
    Motherboard = @{
        Manufacturer = $board.Manufacturer
        Product      = $board.Product
        SerialNumber = $board.SerialNumber
    }
    CPU = @{
        Name        = $cpu.Name.Trim()
        Manufacturer= $cpu.Manufacturer
        Cores       = $cpu.NumberOfCores
        Threads     = $cpu.NumberOfLogicalProcessors
        MaxClockMHz = $cpu.MaxClockSpeed
    }
    Memory = $memoryArray
    Storage = $diskArray
    GPU = $gpuArray
    Network = @{
        IPv4 = if ($network) { $network.IPAddress } else { "Unknown" }
        MAC  = if ($mac) { $mac } else { "Unknown" }
    }
    OperatingSystem = @{
        Name        = $os.Caption
        Version     = $os.Version
        Build       = $os.BuildNumber
        InstallDate = $os.InstallDate
    }
}

# Convert to JSON payload
$json = $info | ConvertTo-Json -Depth 6

Write-Host "Sending specifications to inventory server at $ReceiverUrl..." -ForegroundColor Yellow

# Submit payload
try {
    $response = Invoke-RestMethod -Uri $ReceiverUrl \`
        -Method Post \`
        -Body $json \`
        -ContentType "application/json" \`
        -Headers @{ "X-Computer-Name" = $env:COMPUTERNAME }
    Write-Host "Successfully reported specifications to server!" -ForegroundColor Green
} catch {
    Write-Host "Failed to report specs: $_" -ForegroundColor Red
}
`;

    const handleCopyScript = () => {
        navigator.clipboard.writeText(powershellScript);
        alert('PowerShell collector script copied to clipboard!');
    };

    return (
        <div className="space-y-6">
            
            {/* Quick Summary Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total inventoried */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider">Inventoried Machines</span>
                            <h3 className="text-3xl font-black text-indigo-650 mt-1">{totalComputers}</h3>
                        </div>
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Avg RAM */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider">Average Capacity RAM</span>
                            <h3 className="text-3xl font-black text-cyan-600 mt-1">{avgRam} <span className="text-sm font-medium text-slate-500">GB</span></h3>
                        </div>
                        <div className="p-3 bg-cyan-50 text-cyan-600 rounded-xl">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Avg Disk */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider">Average Storage Size</span>
                            <h3 className="text-3xl font-black text-amber-600 mt-1">{avgStorage} <span className="text-sm font-medium text-slate-500">GB</span></h3>
                        </div>
                        <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 01-2 2H6a2 2 0 01-2-2m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* OS Distribution Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider">Primary OS</span>
                            <h3 className="text-lg font-bold text-rose-650 mt-1 truncate max-w-[170px]">
                                {specs.length > 0 ? (specs[0].os_name ? specs[0].os_name.replace('Microsoft ', '') : 'Windows OS') : 'N/A'}
                            </h3>
                        </div>
                        <div className="p-3 bg-rose-50 text-rose-600 rounded-xl shrink-0">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter and Table Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                
                {/* Controller Action Rows */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 mb-6">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Collected Computer Specifications</h2>
                        <p className="text-xs text-slate-550">Automatic scans from remote computers and manually imported spec sheets.</p>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Copy Collector Script */}
                        <button
                            onClick={() => setIsScriptOpen(true)}
                            className="flex items-center space-x-1.5 px-3.5 py-2 bg-indigo-50 text-indigo-650 font-semibold rounded-xl text-xs hover:bg-indigo-100 transition-all border border-indigo-100"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Collection Script</span>
                        </button>

                        {/* Import JSON File */}
                        <button
                            onClick={() => setIsUploadOpen(true)}
                            className="flex items-center space-x-1.5 px-3.5 py-2 bg-cyan-50 text-cyan-650 font-semibold rounded-xl text-xs hover:bg-cyan-100 transition-all border border-cyan-100"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                            <span>Import JSON</span>
                        </button>

                        {/* Export CSV file */}
                        <a
                            href="/api/computer-specs/export"
                            className="flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-650 font-semibold rounded-xl text-xs hover:bg-emerald-100 transition-all border border-emerald-100"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>Export CSV</span>
                        </a>
                    </div>
                </div>

                {/* Search / filter row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {/* Search query input */}
                    <div className="relative md:col-span-2">
                        <input
                            type="text"
                            placeholder="Search by Computer Name, CPU, GPU, OS, IP Address..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all"
                        />
                        <div className="absolute left-3 top-3.5 text-slate-400">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                    </div>

                    {/* OS selection filter */}
                    <div>
                        <select
                            value={osFilter}
                            onChange={(e) => setOsFilter(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all bg-white"
                        >
                            <option value="All">All Operating Systems</option>
                            {osTypes.filter(o => o !== 'All').map(os => (
                                <option key={os} value={os}>{os}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Table View list */}
                {isLoading && specs.length === 0 ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
                    </div>
                ) : filteredSpecs.length === 0 ? (
                    <div className="text-center py-16 border-2 border-dashed border-slate-100 rounded-2xl">
                        <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <p className="text-sm font-bold text-slate-700">No specifications logged</p>
                        <p className="text-xs text-slate-500 mt-1">Try importing a client computer's JSON file or setting up the automatic agent script.</p>
                        <button
                            onClick={() => setIsUploadOpen(true)}
                            className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
                        >
                            Import First JSON
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100">
                            <thead>
                                <tr className="text-left text-xs font-bold text-slate-450 uppercase tracking-wider bg-slate-50/50">
                                    <th className="px-6 py-4">Machine Name</th>
                                    <th className="px-6 py-4">User</th>
                                    <th className="px-6 py-4">OS Version</th>
                                    <th className="px-6 py-4">CPU Detail</th>
                                    <th className="px-6 py-4 text-center">RAM</th>
                                    <th className="px-6 py-4 text-center">Storage</th>
                                    <th className="px-6 py-4">Last Collected</th>
                                    <th className="px-6 py-4 text-center">Detail</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm text-slate-650">
                                {filteredSpecs.map((spec) => (
                                    <tr key={spec.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4 font-bold text-slate-800">
                                            {spec.computer_name}
                                        </td>
                                        <td className="px-6 py-4 font-mono text-xs">
                                            {spec.username || <span className="text-slate-400">N/A</span>}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                                                {spec.os_name ? spec.os_name.replace('Microsoft ', '') : 'N/A'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 max-w-[200px] truncate" title={spec.cpu_name}>
                                            {spec.cpu_name || 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 text-center font-semibold text-indigo-650">
                                            {spec.ram_capacity ? `${spec.ram_capacity} GB` : '0 GB'}
                                        </td>
                                        <td className="px-6 py-4 text-center font-semibold text-cyan-650">
                                            {spec.storage_capacity ? `${Math.round(spec.storage_capacity)} GB` : '0 GB'}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                                            {new Date(spec.updated_at).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button
                                                onClick={() => setSelectedSpec(spec)}
                                                className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-xs font-semibold transition-all border border-indigo-100/50"
                                            >
                                                View Specs
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal: Drag & Drop Manual Import JSON */}
            {isUploadOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in fade-in-50 zoom-in-95 duration-200">
                        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-slate-800">Import Computer JSON File</h3>
                            <button 
                                onClick={() => { setIsUploadOpen(false); setUploadStatus({ type: '', message: '' }); }}
                                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-all"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <p className="text-xs text-slate-500">
                                Drag and drop a specifications JSON file collected from another computer here, or choose it from your system.
                            </p>

                            {/* Dropzone area */}
                            <div 
                                onDragEnter={handleDrag}
                                onDragOver={handleDrag}
                                onDragLeave={handleDrag}
                                onDrop={handleDrop}
                                className={`border-2 border-dashed rounded-2xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-all duration-200 ${
                                    dragActive 
                                        ? 'border-indigo-500 bg-indigo-50/50 scale-[0.99]' 
                                        : 'border-slate-300 hover:border-slate-400 bg-slate-50/30'
                                }`}
                                onClick={() => document.getElementById('json-file-input').click()}
                            >
                                <input 
                                    id="json-file-input" 
                                    type="file" 
                                    accept=".json" 
                                    className="hidden" 
                                    onChange={handleFileInput} 
                                />
                                <div className="p-4 bg-slate-100 text-slate-500 rounded-full mb-3">
                                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                </div>
                                <p className="text-sm font-semibold text-slate-700">Drag file here or click to choose</p>
                                <p className="text-xs text-slate-400 mt-1">Supports files like <code>PROGRAMMER-OJT3.json</code></p>
                            </div>

                            {/* Status Alert message */}
                            {uploadStatus.message && (
                                <div className={`p-4 rounded-xl text-xs flex items-center space-x-2 font-medium ${
                                    uploadStatus.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                                    uploadStatus.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                    'bg-indigo-50 text-indigo-700 border border-indigo-100'
                                }`}>
                                    {uploadStatus.type === 'loading' && (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-500 shrink-0 mr-1" />
                                    )}
                                    <span>{uploadStatus.message}</span>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => { setIsUploadOpen(false); setUploadStatus({ type: '', message: '' }); }}
                                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-all"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Client PowerShell script copy */}
            {isScriptOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-100 animate-in fade-in-50 zoom-in-95 duration-200">
                        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-slate-800">Auto-Collection Client Script</h3>
                            <button 
                                onClick={() => setIsScriptOpen(false)}
                                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-all"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="text-xs text-slate-600 leading-relaxed">
                                <p className="font-semibold text-slate-800">How to collect specifications from other computers:</p>
                                <ol className="list-decimal pl-4 space-y-1 mt-1 text-slate-550">
                                    <li>Copy the PowerShell script below using the copy button.</li>
                                    <li>Open <strong>PowerShell</strong> as Administrator on the target machine you want to scan.</li>
                                    <li>Paste the script and press <strong>Enter</strong>.</li>
                                    <li>The target machine will scan its local hardware components and automatically POST the report straight back to this dashboard.</li>
                                </ol>
                            </div>

                            {/* Script window */}
                            <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-950 font-mono text-xs text-slate-300">
                                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900 text-[10px] text-slate-500">
                                    <span>inventory_collector.ps1</span>
                                    <button 
                                        onClick={handleCopyScript}
                                        className="text-indigo-400 hover:text-indigo-300 font-semibold uppercase tracking-wider"
                                    >
                                        Copy Script
                                    </button>
                                </div>
                                <pre className="p-4 max-h-[300px] overflow-y-auto whitespace-pre leading-relaxed select-all">
                                    {powershellScript}
                                </pre>
                            </div>
                        </div>

                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                            <span className="text-[10px] font-mono text-slate-400">Endpoint: http://{window.location.hostname || '127.0.0.1'}:8000/api/computer-specs</span>
                            <button
                                onClick={() => setIsScriptOpen(false)}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-all shadow-sm"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Detailed Spec breakdown */}
            {selectedSpec && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-50 rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden border border-slate-100 flex flex-col max-h-[85vh] animate-in fade-in-50 zoom-in-95 duration-200">
                        {/* Header banner */}
                        <div className="px-6 py-5 bg-gradient-to-r from-indigo-900 to-indigo-950 text-white flex items-center justify-between shadow-sm shrink-0">
                            <div>
                                <div className="flex items-center space-x-2">
                                    <h3 className="font-black text-lg tracking-tight">{selectedSpec.computer_name}</h3>
                                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-[10px] text-indigo-200 font-semibold border border-indigo-500/25">
                                        IP: {selectedSpec.ip_address || 'Local'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-300 mt-0.5">Hardware audit summary — collected {new Date(selectedSpec.updated_at).toLocaleString()}</p>
                            </div>
                            <button 
                                onClick={() => setSelectedSpec(null)}
                                className="text-indigo-200 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-all"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Tab Switcher */}
                        <div className="flex border-b border-slate-200 bg-white px-6 shrink-0">
                            <button
                                onClick={() => setModalTab('formatted')}
                                className={`py-3 px-4 text-xs font-bold border-b-2 transition-all ${
                                    modalTab === 'formatted'
                                        ? 'border-indigo-650 text-indigo-650'
                                        : 'border-transparent text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Formatted Specs
                            </button>
                            <button
                                onClick={() => setModalTab('raw')}
                                className={`py-3 px-4 text-xs font-bold border-b-2 transition-all ${
                                    modalTab === 'raw'
                                        ? 'border-indigo-650 text-indigo-650'
                                        : 'border-transparent text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Raw Payload JSON
                            </button>
                        </div>

                        {/* Detailed scrollable spec info */}
                        <div className="p-6 space-y-6 overflow-y-auto flex-grow">
                            {modalTab === 'raw' ? (
                                <div className="bg-slate-950 text-slate-300 rounded-xl p-5 font-mono text-xs overflow-x-auto select-all leading-relaxed border border-slate-900 shadow-inner">
                                    <pre className="max-w-full whitespace-pre-wrap break-all">
                                        {JSON.stringify(selectedSpec.raw_json, null, 2)}
                                    </pre>
                                </div>
                            ) : (
                                <>
                                    {/* Layout Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        
                                        {/* Machine Profile card */}
                                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3.5">
                                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">System Profile</h4>
                                            <div className="grid grid-cols-3 gap-2 text-xs">
                                                <div className="text-slate-500">Host Name:</div>
                                                <div className="col-span-2 font-bold text-slate-800">{selectedSpec.computer_name}</div>
                                                
                                                <div className="text-slate-500">Logon User:</div>
                                                <div className="col-span-2 font-bold text-slate-800">{selectedSpec.username || 'N/A'}</div>

                                                <div className="text-slate-500">OS Version:</div>
                                                <div className="col-span-2 text-slate-700 font-medium">{selectedSpec.os_name || 'N/A'}</div>

                                                <div className="text-slate-500">Network IP:</div>
                                                <div className="col-span-2 font-mono text-slate-700">{selectedSpec.ip_address || 'N/A'}</div>

                                                <div className="text-slate-500">MAC Address:</div>
                                                <div className="col-span-2 font-mono text-slate-700">{selectedSpec.mac_address || 'N/A'}</div>

                                                <div className="text-slate-500">UUID:</div>
                                                <div className="col-span-2 font-mono text-[10px] text-slate-600 break-all">{selectedSpec.uuid || 'N/A'}</div>
                                            </div>
                                        </div>

                                        {/* Motherboard / BIOS card */}
                                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3.5">
                                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Board & Firmware</h4>
                                            <div className="grid grid-cols-3 gap-2 text-xs">
                                                <div className="text-slate-500">Motherboard:</div>
                                                <div className="col-span-2 font-bold text-slate-800">
                                                    {selectedSpec.raw_json?.Motherboard?.Manufacturer || selectedSpec.raw_json?.motherboard?.manufacturer || 'N/A'} {selectedSpec.raw_json?.Motherboard?.Product || selectedSpec.raw_json?.motherboard?.product || selectedSpec.raw_json?.Motherboard?.Model || selectedSpec.raw_json?.motherboard?.model || ''}
                                                </div>

                                                <div className="text-slate-500">Board Serial:</div>
                                                <div className="col-span-2 font-mono text-slate-700">{selectedSpec.raw_json?.Motherboard?.SerialNumber || selectedSpec.raw_json?.motherboard?.serialNumber || 'N/A'}</div>

                                                <div className="text-slate-500">BIOS Vendor:</div>
                                                <div className="col-span-2 text-slate-700">{selectedSpec.raw_json?.BIOS?.Manufacturer || selectedSpec.raw_json?.bios?.manufacturer || 'N/A'}</div>

                                                <div className="text-slate-500">BIOS Version:</div>
                                                <div className="col-span-2 text-slate-700">{selectedSpec.raw_json?.BIOS?.Version || selectedSpec.raw_json?.bios?.version || 'N/A'}</div>

                                                <div className="text-slate-500">BIOS Serial:</div>
                                                <div className="col-span-2 font-mono text-slate-700">{selectedSpec.raw_json?.BIOS?.SerialNumber || selectedSpec.raw_json?.bios?.serialNumber || 'N/A'}</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Processors / Graphics Row */}
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Processor & Graphics (CPU & GPU)</h4>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                                            {/* CPU segment */}
                                            <div className="space-y-2.5">
                                                <div className="flex items-center space-x-2">
                                                    <div className="p-1.5 bg-indigo-50 text-indigo-650 rounded-lg text-xs font-bold font-mono">CPU</div>
                                                    <span className="text-sm font-bold text-slate-800">{selectedSpec.cpu_name || 'N/A'}</span>
                                                </div>
                                                <div className="grid grid-cols-3 gap-2 text-xs pl-8">
                                                    <div className="text-slate-500">Manufacturer:</div>
                                                    <div className="col-span-2 text-slate-700 font-medium">{selectedSpec.raw_json?.CPU?.Manufacturer || selectedSpec.raw_json?.cpu?.manufacturer || 'N/A'}</div>

                                                    <div className="text-slate-500">Cores / Threads:</div>
                                                    <div className="col-span-2 text-slate-700 font-semibold">
                                                        {selectedSpec.cpu_cores || 'N/A'} Cores / {selectedSpec.cpu_threads || 'N/A'} Threads
                                                    </div>

                                                    <div className="text-slate-500">Max Clock:</div>
                                                    <div className="col-span-2 text-slate-700">
                                                        {selectedSpec.raw_json?.CPU?.MaxClockMHz || selectedSpec.raw_json?.cpu?.maxClockMHz || selectedSpec.raw_json?.cpu?.speed ? `${((selectedSpec.raw_json?.CPU?.MaxClockMHz || selectedSpec.raw_json?.cpu?.maxClockMHz || selectedSpec.raw_json?.cpu?.speed) / 1000).toFixed(2)} GHz` : 'N/A'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* GPU segment */}
                                            <div className="space-y-2.5 pt-4 md:pt-0 md:pl-4">
                                                <div className="flex items-center space-x-2">
                                                    <div className="p-1.5 bg-emerald-50 text-emerald-650 rounded-lg text-xs font-bold font-mono">GPU</div>
                                                    <span className="text-sm font-bold text-slate-800">
                                                        {selectedSpec.gpu_name || 'Generic Display Adapter'}
                                                    </span>
                                                </div>
                                                {Array.isArray(selectedSpec.raw_json?.GPU) && selectedSpec.raw_json.GPU.length > 0 ? (
                                                    selectedSpec.raw_json.GPU.map((gpu, idx) => (
                                                        <div key={idx} className="grid grid-cols-3 gap-2 text-xs pl-8 border-t border-slate-50 pt-2 first:border-0 first:pt-0">
                                                            <div className="text-slate-500">Adapter name:</div>
                                                            <div className="col-span-2 text-slate-700 font-medium">{gpu.Name || gpu.name || 'N/A'}</div>
                                                            
                                                            <div className="text-slate-500">Driver Ver:</div>
                                                            <div className="col-span-2 font-mono text-slate-600">{gpu.DriverVersion || gpu.driverVersion || 'N/A'}</div>
                                                        </div>
                                                    ))
                                                ) : selectedSpec.raw_json?.GPU || selectedSpec.raw_json?.gpu ? (
                                                    <div className="text-xs text-slate-700 pl-8 font-medium">
                                                        {typeof selectedSpec.raw_json.GPU === 'string' ? selectedSpec.raw_json.GPU : typeof selectedSpec.raw_json.gpu === 'string' ? selectedSpec.raw_json.gpu : 'Details not listable.'}
                                                    </div>
                                                ) : (
                                                    <div className="text-xs text-slate-500 italic pl-8">No detailed GPU adapters found.</div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* RAM sticks details table */}
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Memory Modules (RAM)</h4>
                                            <span className="text-xs font-bold text-indigo-650">Total RAM: {selectedSpec.ram_capacity} GB</span>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full divide-y divide-slate-100 text-xs">
                                                <thead>
                                                    <tr className="text-left text-slate-400 uppercase font-bold">
                                                        <th className="py-2">Slot/Capacity</th>
                                                        <th className="py-2">Part Number</th>
                                                        <th className="py-2 text-center">Clock Speed</th>
                                                        <th className="py-2">Manufacturer</th>
                                                        <th className="py-2">Serial Number</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50 text-slate-650">
                                                    {Array.isArray(selectedSpec.raw_json?.Memory) && selectedSpec.raw_json.Memory.length > 0 ? (
                                                        selectedSpec.raw_json.Memory.map((mem, idx) => (
                                                            <tr key={idx}>
                                                                <td className="py-2 font-bold text-slate-700">Module {idx + 1} ({mem.CapacityGB || mem.capacity || 'N/A'} GB)</td>
                                                                <td className="py-2 font-mono text-slate-500">{mem.PartNumber || mem.partNumber || 'N/A'}</td>
                                                                <td className="py-2 text-center font-medium text-slate-700">{mem.SpeedMHz || mem.speed ? `${mem.SpeedMHz || mem.speed} MHz` : 'N/A'}</td>
                                                                <td className="py-2">{mem.Manufacturer || mem.manufacturer || 'Unknown'}</td>
                                                                <td className="py-2 font-mono text-[10px] text-slate-500">{mem.SerialNumber || mem.serialNumber || 'N/A'}</td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr>
                                                            <td colSpan="5" className="py-4 text-center text-slate-450 italic">No structured memory module details found.</td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Storage drives details table */}
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Storage Devices</h4>
                                            <span className="text-xs font-bold text-cyan-650">Total Storage: {Math.round(selectedSpec.storage_capacity)} GB</span>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full divide-y divide-slate-100 text-xs">
                                                <thead>
                                                    <tr className="text-left text-slate-400 uppercase font-bold">
                                                        <th className="py-2">Disk ID / Model</th>
                                                        <th className="py-2 text-center">Capacity</th>
                                                        <th className="py-2 text-center">Bus Interface</th>
                                                        <th className="py-2">Serial Number</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50 text-slate-650">
                                                    {Array.isArray(selectedSpec.raw_json?.Storage) && selectedSpec.raw_json.Storage.length > 0 ? (
                                                        selectedSpec.raw_json.Storage.map((disk, idx) => (
                                                            <tr key={idx}>
                                                                <td className="py-2 font-bold text-slate-700">Disk {idx + 1}: {disk.Model || disk.model || 'Generic HDD/SSD'}</td>
                                                                <td className="py-2 text-center font-bold text-cyan-600">{disk.SizeGB || disk.size || disk.sizeGB ? `${Math.round(disk.SizeGB || disk.size || disk.sizeGB)} GB` : 'N/A'}</td>
                                                                <td className="py-2 text-center font-mono text-slate-600 bg-slate-50 rounded px-1.5 py-0.5 inline-block my-1">{disk.Interface || disk.interface || 'N/A'}</td>
                                                                <td className="py-2 font-mono text-slate-550">{disk.SerialNumber || disk.serialNumber || 'N/A'}</td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr>
                                                            <td colSpan="4" className="py-4 text-center text-slate-450 italic">No structured storage device details found.</td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Modal Footer actions */}
                        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
                            <button
                                onClick={() => setSelectedSpec(null)}
                                className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
                            >
                                Close Details
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

