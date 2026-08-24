import { useState, useEffect, useRef, useCallback } from 'react';
import api from '@/lib/api';

/**
 * useComputerScan
 * Owns the state and side-effects for the Computer Specs "scan sessions":
 * Full (ARP) scan, per-subnet ARP scan (driven by RoutedSubnetSettingsModal),
 * and the single-IP remote scan (RemoteScan / ScanResults modals), including the
 * background Horizon polling that refreshes the table while jobs drain.
 *
 * It needs access to the page's spec-refresh callbacks so a completed scan can
 * repopulate the table; the page keeps data fetching itself.
 */
export function useComputerScan({ fetchSpecs, silentFetchSpecs }) {
    // Full/subnet scan session
    const [arpEntries, setArpEntries] = useState([]);
    const [scanScope, setScanScope] = useState(null);
    const [isPolling, setIsPolling] = useState(false);
    const prevPendingRef = useRef(null);
    const [isFullScanActive, setIsFullScanActive] = useState(false);
    const [isScanningSubnet, setIsScanningSubnet] = useState(false);
    const [subnetScanStatus, setSubnetScanStatus] = useState('');
    // 'scanning' | 'done' | null — drives the bottom-right toast notification
    const [scanToast, setScanToast] = useState(null);
    // Error banner text for a failed / "no subnets configured" full scan
    const [fullScanError, setFullScanError] = useState('');
    const scanToastTimerRef = useRef(null);

    // Single-IP remote scan UI
    const [showRemoteForm, setShowRemoteForm] = useState(false);
    const [remoteForm, setRemoteForm] = useState({ ip: '192.168.' });
    const [isRemoteScanning, setIsRemoteScanning] = useState(false);
    const [remoteScanError, setRemoteScanError] = useState('');

    // Scan-result modal
    const [isScanModalOpen, setIsScanModalOpen] = useState(false);
    const [scanModalTitle, setScanModalTitle] = useState('Scan Results');
    const [scanType, setScanType] = useState('specs');
    const [isScanLoading, setIsScanLoading] = useState(false);
    const [scanOutput, setScanOutput] = useState('');
    const [scanError, setScanError] = useState('');
    const [scanRanAt, setScanRanAt] = useState('');
    const [scanSource, setScanSource] = useState('');

    // Poll pending job count only while a scan is in progress.
    // Continuously refreshes specs table as jobs finish, stopping automatically once the queue drains to zero.
    useEffect(() => {
        if (!isPolling) return;

        const intervalId = setInterval(async () => {
            try {
                const res = await api.get('/api/jobs/pending');
                const current = res.data.pending ?? 0;

                // Silently refresh specs table on each poll tick to show real-time progress
                await silentFetchSpecs();

                // Stop polling once all jobs and pending DB entries are complete
                if (current === 0) {
                    setIsPolling(false);
                    setIsFullScanActive(false);
                }
            } catch { /* ignore */ }
        }, 2000);
        return () => clearInterval(intervalId);
    }, [isPolling, silentFetchSpecs]);

    const handleArp = useCallback(async () => {
        // Full Scan: kick off the ARP discovery pipeline in the background and
        // let the normal scan flow (spec refresh + pending-job polling) update
        // the dashboard/status UI. No raw ARP results popup is shown.
        // Reset ARP entries so the online/offline dots show as unknown
        // (light gray) while a new scan is in progress.
        setArpEntries([]);
        setIsFullScanActive(true);

        // Show scanning state immediately so the user knows the button worked
        setScanToast('scanning');
        clearTimeout(scanToastTimerRef.current);

        try {
            const response = await api.get('/api/arp');
            const data = response.data;

            if (data.no_targets) {
                // Server returned no enabled subnets configured.
                setFullScanError(data.message || 'No enabled subnets are configured for scanning.');
                setIsFullScanActive(false);
                setScanToast(null);

                // Auto-dismiss the error banner so the user can read it.
                clearTimeout(scanToastTimerRef.current);
                scanToastTimerRef.current = setTimeout(() => setFullScanError(''), 5000);

                return;
            }

            setScanScope(data.scan_scope || null);
            setArpEntries(data.entries || []);

            // Silently refresh the table immediately, then poll while background scan jobs complete
            await silentFetchSpecs();
            prevPendingRef.current = null;
            setIsPolling(true);

            // Briefly show a success state then dismiss the toast
            setScanToast('done');
            scanToastTimerRef.current = setTimeout(() => setScanToast(null), 2500);
        } catch (error) {
            const message = error?.response?.data?.message || error.message || 'Full Scan failed.';
            console.error('Full Scan failed:', message);
            setFullScanError(message);
            setIsFullScanActive(false);
            setScanToast(null);

            // Auto-dismiss the error banner so it does not linger.
            clearTimeout(scanToastTimerRef.current);
            scanToastTimerRef.current = setTimeout(() => setFullScanError(''), 5000);
        }
    }, [silentFetchSpecs]);

    const handleComputerSpecs = useCallback(() => {
        // Manual scan of a single IP. Credentials are not collected here — the
        // backend falls back to its configured credentials/environment.
        setRemoteForm({ ip: '192.168.' });
        setRemoteScanError('');
        setShowRemoteForm(true);
    }, []);

    const handleRemoteScanSubmit = useCallback(async () => {
        const { ip } = remoteForm;
        if (!ip) {
            setRemoteScanError('Please enter an IP address.');
            return;
        }

        setIsRemoteScanning(true);
        setRemoteScanError('');
        setScanModalTitle('Remote Computer Specs');
        setScanType('specs');
        setScanOutput('');
        setScanError('');
        setScanSource('');
        setScanRanAt('');
        setShowRemoteForm(false);
        setIsScanModalOpen(true);
        setIsScanLoading(true);

        try {
            const response = await api.post('/api/computer-specs/remote', { ip });
            const data = response.data;

            setScanOutput(JSON.stringify(data.inventory || data, null, 2));
            setScanRanAt(data.scanned_at || data.timestamp || '');
            setScanSource(data.target_ip || ip);

            // Refresh specs dashboard table to include the newly scanned spec
            await fetchSpecs();
        } catch (error) {
            const message = error.response?.data?.message || error.message || 'Unable to scan remote computer.';
            setScanError(message);
        } finally {
            setIsScanLoading(false);
            setIsRemoteScanning(false);
        }
    }, [remoteForm, fetchSpecs]);

    // Per-subnet scan (RoutedSubnetSettingsModal) callbacks
    const handleSubnetScanStart = useCallback(() => setIsScanningSubnet(true), []);
    const handleSubnetScanStatusChange = useCallback((status) => setSubnetScanStatus(status), []);

    const handleSubnetScanComplete = useCallback(async (scanData) => {
        if (scanData?.scan_scope) {
            setScanScope(scanData.scan_scope);
        }
        if (scanData?.entries) {
            setArpEntries(scanData.entries);
        }
        // Immediately refresh the computer specs table, then poll
        // while the background GetComputerSpecsJob jobs complete
        await silentFetchSpecs();
        prevPendingRef.current = null;
        setIsPolling(true);
        setIsScanningSubnet(false);
        setSubnetScanStatus('');
    }, [silentFetchSpecs]);

    const closeRemoteForm = useCallback(() => {
        setShowRemoteForm(false);
        setRemoteScanError('');
    }, []);

    const closeScanResults = useCallback(() => setIsScanModalOpen(false), []);

    // Reset scan state after the specs list is cleared (Clear List action).
    const resetScanState = useCallback(() => {
        setArpEntries([]);
        setIsPolling(false);
        setIsFullScanActive(false);
        setScanToast(null);
    }, []);

    // On page load, if the backend still has pending scan jobs (e.g. a scan was
    // running when the page was closed), resume live polling + the scanning toast
    // so the table keeps refreshing until the queue drains.
    const resumeScanIfPending = useCallback(async () => {
        try {
            const res = await api.get('/api/jobs/pending');
            const pending = res.data.pending ?? 0;
            if (pending > 0) {
                setIsPolling(true);
                setScanToast('scanning');
            }
        } catch { /* ignore */ }
    }, []);

    return {
        arpEntries,
        scanScope,
        isPolling,
        isFullScanActive,
        isScanningSubnet,
        subnetScanStatus,
        scanToast,
        fullScanError,
        resumeScanIfPending,
        handleArp,
        handleComputerSpecs,
        handleRemoteScanSubmit,
        handleSubnetScanStart,
        handleSubnetScanStatusChange,
        handleSubnetScanComplete,
        resetScanState,
        showRemoteForm,
        remoteForm,
        setRemoteForm,
        isRemoteScanning,
        remoteScanError,
        closeRemoteForm,
        isScanModalOpen,
        scanModalTitle,
        scanType,
        isScanLoading,
        scanOutput,
        scanError,
        scanRanAt,
        scanSource,
        closeScanResults,
    };
}
