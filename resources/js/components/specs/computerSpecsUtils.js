// Pure, rendering-agnostic helpers for the Computer Specs feature.
// Colocated with the feature (like floorplan keeps its helpers local) and shared
// by the page container, the table components and the spec-detail modal.

// ----- Formatting -----

export function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
        return dateStr;
    }
}

// Formats a record's last-updated timestamp for the freshness tooltip.
export function formatLastScanTime(value) {
    if (!value) return 'Never';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Never';
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
}

// ----- Network / online-status resolution -----

export const isScanned = (s) => s.scan_status === 'scanned';

// Normalize MAC addresses for comparison
export const normalizeMac = (mac) => (mac || '').toLowerCase().replace(/-/g, ':');

// Helper to extract subnet prefix (matching ComputerStatusResolver)
export const normalizeSubnetPrefix = (ipOrSubnet) => {
    if (!ipOrSubnet) return '';
    const trimmed = String(ipOrSubnet).trim().replace(/\.x$/i, '').replace(/\.$/, '');
    const parts = trimmed.split('.');
    return parts.length >= 3 ? parts.slice(0, 3).join('.') : trimmed;
};

// Helper to get host octet
const getHostOctet = (ip) => {
    const parts = String(ip || '').trim().split('.');
    return parts.length >= 4 ? parseInt(parts[3], 10) : 0;
};

// Check if an IP address falls within the current scan scope (matching ComputerStatusResolver)
export const isIpInScanScope = (ip, scope) => {
    if (!ip || !scope) return false;
    const prefix = normalizeSubnetPrefix(ip);
    if (!prefix) return false;

    const ranges = scope.ranges || [];
    if (Array.isArray(ranges) && ranges.length > 0) {
        const host = getHostOctet(ip);
        for (const range of ranges) {
            const rangeSubnet = normalizeSubnetPrefix(range.subnet);
            const maxHost = parseInt(range.max_host ?? range.end ?? 255, 10);
            if (rangeSubnet === prefix && host >= 0 && host <= maxHost) {
                return true;
            }
        }
        return false;
    }

    const subnets = scope.subnets || [];
    if (Array.isArray(subnets) && subnets.length > 0) {
        const normalizedSubnets = subnets.map((s) => normalizeSubnetPrefix(s));
        return normalizedSubnets.includes(prefix);
    }

    return false;
};

// Check if the device was discovered in the current active ARP scan
export const isDiscoveredInScan = (spec, entries) => {
    if (!Array.isArray(entries) || entries.length === 0) return false;
    const specMac = normalizeMac(spec.mac_address);
    const specIp = (spec.ip_address || '').trim();

    return entries.some((e) => {
        const entryMac = normalizeMac(e.mac_address);
        if (specMac && entryMac && specMac !== '00:00:00:00:00:00' && entryMac !== '00:00:00:00:00:00' && specMac === entryMac) {
            return true;
        }
        const entryIp = (e.ip_address || '').trim();
        if (specIp && entryIp && specIp === entryIp) {
            return true;
        }
        return false;
    });
};

// Whether the current session has an active scan with discovered-host results.
export const hasActiveScanEntries = (entries, scope) =>
    Array.isArray(entries) && entries.length > 0 && scope != null;

// Centralized Status Resolver for Frontend Table Rendering
export const resolveComputerStatus = (spec, entries, scope) => {
    const activeScan = hasActiveScanEntries(entries, scope);
    const inScope = activeScan && isIpInScanScope(spec.ip_address, scope);
    const discovered = activeScan && isDiscoveredInScan(spec, entries);
    const scanStatus = spec.scan_status;

    // No active scan in session or computer is OUTSIDE SCAN SCOPE -> PRESERVE EXISTING STATE
    if (!activeScan || !inScope) {
        if (scanStatus === 'pending') return { online: 'pending', spec: 'pending' };
        if (scanStatus === 'scanned') return { online: 'online', spec: 'scanned' };
        if (scanStatus === 'failed') return { online: 'offline', spec: 'failed' };
        return { online: 'unknown', spec: 'unknown' };
    }

    // Inside active scan scope
    if (discovered) {
        if (scanStatus === 'pending') {
            // Found + Pending: Yellow Online | Gray Spec
            return { online: 'pending', spec: 'pending' };
        }
        if (scanStatus === 'failed') {
            // Found + Failed: Green Online | Red Spec (reachable, but spec scan failed)
            return { online: 'online', spec: 'failed' };
        }
        // Found + Success: Green Online | Green Spec
        return { online: 'online', spec: 'scanned' };
    } else {
        // Not found + in scope: Dark Gray Online | Red Spec
        return { online: 'offline', spec: 'failed' };
    }
};

// ----- Filtering / sorting -----

export const filterSpecs = (specs, { search, deptFilter }) => {
    return specs.filter((s) => {
        const q = search.toLowerCase();
        const matchSearch = [s.ip_address, s.mac_address, s.computer_name, s.employee_name, s.username, s.os_name, s.cpu_name, s.gpu_name].some((v) => v && v.toLowerCase().includes(q));
        const dept = s.employee_department || s.department || 'Unassigned';
        const matchDept = deptFilter === 'All' || dept.toUpperCase() === deptFilter.toUpperCase();
        return matchSearch && matchDept;
    });
};

export const sortSpecs = (filteredSpecs, { userSorted, sortBy, sortOrder }) => {
    return [...filteredSpecs].sort((a, b) => {
        // Default view: successfully scanned machines grouped at top, most recent first.
        // Once the user clicks a column header, fall back to normal full-list sorting.
        if (!userSorted) {
            const aScanned = isScanned(a) ? 1 : 0;
            const bScanned = isScanned(b) ? 1 : 0;
            if (aScanned !== bScanned) return bScanned - aScanned;
            return new Date(b.updated_at) - new Date(a.updated_at);
        }

        let va = a[sortBy] ?? '', vb = b[sortBy] ?? '';
        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();
        return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0;
    });
};

// ----- Spec detail view model -----

// Human-friendly label for raw JSON keys
export const formatLabel = (str) => {
    return str
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

// Heuristic mirror of App\Services\ComputerSpecParserService::isOnBoardGpu —
// identifies on-board / integrated / virtual display adapters so the main
// (discrete) graphics card can be preferred when WMI reports multiple controllers.
const ONBOARD_GPU_TOKENS = [
    'virtual', 'vmware', 'citrix', 'parsec', 'qemu',
    'remote display', 'remote desktop', 'aspeed', 'aspe', 'matrox',
    'standard vga', 'vga compatible', 'basic display', 'microsoft basic',
    'cirrus', 'eframe', 'onboard', 'on board', 'integrated',
];

export const isOnBoardGpu = (name = '') => {
    const n = name.toLowerCase();
    return ONBOARD_GPU_TOKENS.some((t) => n.includes(t))
        || n.includes('intel')
        || (n.includes('radeon') && n.includes('graphics'));
};

// Derives the displayed hardware fields for the spec-detail modal from a spec's
// raw_json + product assignments. Pure — safe to test in isolation.
export const buildSpecDetailViewModel = (spec) => {
    const raw = spec?.raw_json || {};
    const assignments = spec?.product_assignments || [];

    const biosAssignment = assignments.find((a) => a.product?.type?.toLowerCase() === 'bios');
    const mbAssignment = assignments.find((a) => a.product?.type?.toLowerCase() === 'motherboard');
    const cpuAssignment = assignments.find((a) => a.product?.type?.toLowerCase() === 'cpu');
    const ramAssignments = assignments.filter((a) => a.product?.type?.toLowerCase() === 'ram');
    const storageAssignments = assignments.filter((a) => a.product?.type?.toLowerCase() === 'storage');
    const monitorAssignments = assignments.filter((a) => a.product?.type?.toLowerCase() === 'monitor');

    // BIOS
    const biosData = raw.BIOS || raw.bios || {};
    const biosManufacturer = biosData.Manufacturer || biosData.manufacturer || biosAssignment?.product?.name || 'Standard BIOS';
    const biosSerial = biosData.SerialNumber || biosData.serialnumber || biosData.Serial || biosAssignment?.serial_number || 'N/A';

    // Motherboard
    const motherboardData = raw.Motherboard || raw.motherboard || raw.BaseBoard || {};
    const mbManufacturer = motherboardData.Manufacturer || motherboardData.manufacturer || (mbAssignment?.product?.name ? mbAssignment.product.name.split(' ')[0] : 'Standard Motherboard');
    const mbProduct = motherboardData.Product || motherboardData.product || spec?.motherboard_product || mbAssignment?.product?.name || 'Standard Baseboard';
    const mbSerial = motherboardData.SerialNumber || motherboardData.serialnumber || (mbAssignment?.serial_number && mbAssignment.serial_number !== 'None' ? mbAssignment.serial_number : 'N/A');

    // CPU
    const cpuData = raw.CPU || raw.cpu || {};
    const cpuName = spec?.cpu_name || cpuData.Name || cpuAssignment?.product?.name || 'Unknown Processor';

    // RAM
    const ramSticks = (raw.RAM || raw.Ram || []).map((stick, idx) => {
        // Name looks like "CT8G4SFS8266 8 GB" — capacity is the trailing "<number> GB"
        const name = stick.Name || '';
        const capacityMatch = name.match(/(\d+(?:\.\d+)?)\s*GB\s*$/i);
        const capacityGb = capacityMatch ? capacityMatch[1] : null;
        const partNumber = capacityMatch ? name.slice(0, capacityMatch.index).trim() : name.trim();
        return {
            BankLabel: `Slot ${idx + 1}`,
            CapacityGB: capacityGb,
            PartNumber: partNumber || 'RAM Module',
            SerialNumber: stick.SerialNumber || 'N/A',
        };
    });
    const parsedRamSticks = ramSticks.filter((s) => s.CapacityGB !== null);
    const ramData = raw.RAM || raw.ram || raw.Memory || raw.PhysicalMemory || {};

    const ramSticksToDisplay = parsedRamSticks.length > 0
        ? parsedRamSticks
        : ramAssignments.map((a, idx) => {
            const name = a.product?.name || '';
            const capacityMatch = name.match(/(\d+(?:\.\d+)?)\s*GB\s*$/i);
            const capacityGb = capacityMatch ? capacityMatch[1] : null;
            const partNumber = capacityMatch ? name.slice(0, capacityMatch.index).trim() : name;
            return {
                BankLabel: `Slot ${idx + 1}`,
                CapacityGB: capacityGb || '?',
                PartNumber: partNumber || 'RAM Module',
                SerialNumber: a.serial_number || 'N/A',
            };
        });

    const ramCount = ramData.Count || ramSticks.length || (spec?.ram_capacity ? spec.ram_capacity : ramAssignments.length);


    // Storage
    const storageData = raw.Storage || raw.storage || raw.Disks || raw.Drives || {};
    const parsedStorageDrives = Array.isArray(storageData)
        ? storageData
        : (Array.isArray(storageData.Drives) ? storageData.Drives : (storageData.Model ? [storageData] : []));

    const storageDrives = parsedStorageDrives.length > 0
        ? parsedStorageDrives
        : storageAssignments.map((a, idx) => ({
            Model: a.product?.name || 'Storage Drive',
            SizeGB: 256,
            MediaType: (a.product?.name && (a.product.name.toLowerCase().includes('ssd') || a.product.name.toLowerCase().includes('nvme'))) ? 'SSD' : 'HDD',
            SerialNumber: a.serial_number || 'N/A',
        }));

    const storageCount = storageData.Count || storageDrives.length || (spec?.storage_capacity ? spec.storage_capacity : storageAssignments.length);

    // GPU — Windows/WMI reports every Win32_VideoController, usually listing the
    // on-board chip (Intel HD/UHD Graphics, AMD Radeon "Graphics") before the
    // discrete card. Prefer the first non-on-board candidate so the dashboard
    // matches the Products section (which lists all assigned GPUs accurately).
    const gpuList = Array.isArray(raw.GPU || raw.gpu)
        ? (raw.GPU || raw.gpu)
        : (raw.GPU || raw.gpu ? [raw.GPU || raw.gpu] : []);
    const gpuCandidates = gpuList
        .map((g) => (g && typeof g === 'object' && g.Name ? g.Name : g))
        .filter(Boolean);
    const gpuAssignmentCandidates = assignments
        .filter((a) => a?.product?.type?.toLowerCase() === 'gpu')
        .map((a) => a.product?.name)
        .filter(Boolean);
    const gpuName = spec?.gpu_name?.trim()
        || gpuCandidates.find((n) => !isOnBoardGpu(n))
        || gpuAssignmentCandidates.find((n) => !isOnBoardGpu(n))
        || gpuCandidates[0]
        || gpuAssignmentCandidates[0]
        || 'N/A';

    // Monitor
    const monitorData = raw.Monitor || raw.monitor || {};
    const parsedMonitors = Array.isArray(monitorData)
        ? monitorData
        : (Array.isArray(monitorData.Monitors) ? monitorData.Monitors : (monitorData.Name ? [monitorData] : []));

    const monitorsList = parsedMonitors.length > 0
        ? parsedMonitors
        : monitorAssignments.map((a) => ({
            Name: a.product?.name || 'Monitor / Display',
            SerialNumber: a.serial_number || 'N/A',
        }));

    // Component Cards for All Additional JSON Record Data (anything not handled above)
    const handledKeys = [
        'computer', 'system', 'bios', 'motherboard', 'baseboard',
        'cpu', 'processor', 'ram', 'memory', 'physicalmemory',
        'storage', 'disks', 'drives', 'gpu', 'videocontroller',
        'network', 'netadapter', 'networkadapter', 'networkadapters', 'networkcard',
        'monitor', 'monitors', 'display',
    ];
    const extraEntries = Object.entries(raw).filter(
        ([key]) => !handledKeys.includes(key.toLowerCase()),
    );

    return {
        biosManufacturer,
        biosSerial,
        mbManufacturer,
        mbProduct,
        mbSerial,
        cpuName,
        ramCount,
        ramSticksToDisplay,
        storageCount,
        storageDrives,
        gpuName,
        monitorsList,
        extraEntries,
    };
};