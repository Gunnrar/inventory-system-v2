import React from 'react';
import { Loader2 } from 'lucide-react';

// Subnet scan in-progress banner shown above the header while an individual
// subnet (or full) scan is running.
export default function ScanStatusBanner({ isScanningSubnet, subnetScanStatus }) {
    if (!isScanningSubnet) return null;

    return (
        <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl px-4 py-3 shadow-sm">
            <Loader2 className="w-5 h-5 text-indigo-600 animate-spin flex-shrink-0" />
            <div className="flex-1">
                <p className="text-sm font-semibold text-indigo-900">{subnetScanStatus || 'Subnet Scan in Progress'}</p>
                <p className="text-xs text-indigo-700 mt-0.5">Scanning devices in the network...</p>
            </div>
        </div>
    );
}