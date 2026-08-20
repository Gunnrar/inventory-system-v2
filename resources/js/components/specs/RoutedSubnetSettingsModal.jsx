import React, { useState, useEffect, useCallback } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { AlertTriangle } from 'lucide-react';
import api from '@/lib/api';

const SUBNET_PATTERN = /^\d{1,3}(\.\d{1,3}){2}$/;
const SUBNET_PREFIX = '192.168.';

// Stable client-side identity for rows that have not been persisted yet. New
// rows keep `id === null` (so handleSave knows to POST them), so we need a
// separate unique `uid` to drive React keys and per-row edit/remove actions.
// Without it, every unsaved row shares `id === null` and editing/removing one
// would apply to all of them.
let nextRowUid = 1;
const newRowUid = () => `new-${nextRowUid++}`;

function isValidSubnet(value) {
    const subnet = (value || '').trim();
    if (!SUBNET_PATTERN.test(subnet)) return false;
    return subnet.split('.').every(octet => parseInt(octet, 10) <= 255);
}

function isValidMaxHost(value) {
    if (value === '' || value === null || value === undefined) return false;
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 && n <= 255;
}

export default function RoutedSubnetSettingsModal({ isOpen, onClose, onFullScan, fullScanActive, onScanComplete, onScanStart, onScanStatusChange }) {
    const [subnets, setSubnets] = useState([]);
    const [savedSubnets, setSavedSubnets] = useState([]);
    const [newSubnet, setNewSubnet] = useState({ subnet: SUBNET_PREFIX, max_host: '255' });
    const [addError, setAddError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isScanLoading, setIsScanLoading] = useState(false);
    const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
    const [scanAbortController, setScanAbortController] = useState(null);
    const [clearingWhitelist, setClearingWhitelist] = useState(false);

    const load = useCallback(async () => {
        setIsLoading(true);
        setSaveError('');
        setSuccessMessage('');
        try {
            const response = await api.get('/api/routed-subnets');
            const rows = (response.data || []).map((s) => ({
                id: s.id,
                uid: s.id,
                subnet: s.subnet,
                max_host: s.max_host,
                enabled: s.enabled !== undefined ? s.enabled : true,
            }));
            setSubnets(rows);
            setSavedSubnets(rows);
        } catch (error) {
            setSaveError(error.response?.data?.message || 'Unable to load routed subnets.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isOpen) {
            load();
        } else {
            setShowDiscardConfirm(false);
        }
    }, [isOpen, load]);

    // While the discard confirmation is open, Escape dismisses it (without
    // closing the main modal).
    useEffect(() => {
        if (!showDiscardConfirm) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setShowDiscardConfirm(false);
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showDiscardConfirm]);

    const updateMaxHost = (uid, value) => {
        setSubnets((prev) => prev.map((row) => (row.uid === uid ? { ...row, max_host: value } : row)));
    };

    const toggleEnabled = (uid) => {
        setSubnets((prev) => prev.map((row) => (row.uid === uid ? { ...row, enabled: !row.enabled } : row)));
    };

    const removeRow = (uid) => {
        setSubnets((prev) => prev.filter((row) => row.uid !== uid));
    };

    const handleSubnetInputChange = (e) => {
        let val = e.target.value;

        // If the user deleted down to or below the prefix, reset cleanly to 192.168.
        if (!val || val === '192' || val === '192.' || val === '192.168' || val === '192.168.') {
            setNewSubnet((prev) => ({ ...prev, subnet: SUBNET_PREFIX }));
            return;
        }

        // If it starts with 192.168., extract the rest
        if (val.startsWith(SUBNET_PREFIX)) {
            val = val.slice(SUBNET_PREFIX.length);
        } else if (val.startsWith('192.168')) {
            val = val.slice('192.168'.length).replace(/^\./, '');
        }

        // Normalize anything pasted, e.g. "30.X" or "30."
        val = val.replace(/x$/i, '').replace(/\.$/, '');

        setNewSubnet((prev) => ({ ...prev, subnet: SUBNET_PREFIX + val }));
    };

    const addSubnet = () => {
        const subnet = (newSubnet.subnet || '').trim().replace(/\.x$/i, '').replace(/\.$/, '');
        if (!isValidSubnet(subnet)) {
            setAddError('Enter a valid IPv4 subnet prefix (e.g. 192.168.30).');
            return;
        }
        if (!isValidMaxHost(newSubnet.max_host)) {
            setAddError('Maximum host must be an integer from 0 to 255.');
            return;
        }
        if (subnets.some((row) => row.subnet === subnet)) {
            setAddError(`"${subnet}" is already configured.`);
            return;
        }
        setSubnets((prev) => [...prev, { id: null, uid: newRowUid(), subnet, max_host: Number(newSubnet.max_host) }]);
        setNewSubnet({ subnet: SUBNET_PREFIX, max_host: '255' });
        setAddError('');
    };

    // Normalize the value used for dirty detection so a number (55) and the
    // string a number input produces ("55") are treated as the same value.
    const rowKey = (row) => `${row.id === null ? 'new' : row.id}|${row.subnet}|${String(row.max_host)}|${row.enabled !== undefined ? row.enabled : true}`;
    const isDirty =
        subnets.length !== savedSubnets.length ||
        subnets.some((row, i) => rowKey(row) !== rowKey(savedSubnets[i]));

    const handleSave = async () => {
        for (const row of subnets) {
            if (!isValidSubnet(row.subnet)) {
                setSaveError(`Invalid subnet prefix: ${row.subnet}`);
                return;
            }
            if (!isValidMaxHost(row.max_host)) {
                setSaveError(`Maximum host for ${row.subnet} must be an integer from 0 to 255.`);
                return;
            }
        }

        const seen = new Set();
        for (const row of subnets) {
            if (seen.has(row.subnet)) {
                setSaveError(`Duplicate subnet: ${row.subnet}`);
                return;
            }
            seen.add(row.subnet);
        }

        setIsSaving(true);
        setSaveError('');
        setSuccessMessage('');
        try {
            const currentIds = new Set(subnets.map((row) => row.id).filter((id) => id !== null));
            const previousIds = savedSubnets.map((row) => row.id).filter((id) => id !== null);

            // Removed rows (identified by their persisted id, not the uid).
            for (const id of previousIds) {
                if (!currentIds.has(id)) {
                    await api.delete(`/api/routed-subnets/${id}`);
                }
            }

            // New rows
            for (const row of subnets) {
                if (row.id === null) {
                    await api.post('/api/routed-subnets', {
                        subnet: row.subnet,
                        max_host: Number(row.max_host),
                        enabled: row.enabled !== undefined ? row.enabled : true,
                    });
                }
            }

            // Existing rows (max host and enabled status are editable per subnet)
            for (const row of subnets) {
                if (row.id !== null) {
                    await api.put(`/api/routed-subnets/${row.id}`, {
                        subnet: row.subnet,
                        max_host: Number(row.max_host),
                        enabled: row.enabled !== undefined ? row.enabled : true,
                    });
                }
            }

            // Refresh the displayed configuration from the database. This also
            // resets the "last saved" snapshot, so the dirty flag clears.
            await load();
            setSuccessMessage('Routed subnet configuration saved.');
        } catch (error) {
            const errors = error.response?.data?.errors;
            const message = errors
                ? Object.values(errors).flat().join(' ')
                : (error.response?.data?.message || 'Unable to save routed subnet configuration.');
            setSaveError(message);
        } finally {
            setIsSaving(false);
        }
    };

    const scanSubnet = async (row) => {
        if (isDirty) {
            setSaveError('Please save your changes before scanning a subnet.');
            return;
        }
        setIsScanLoading(true);
        setSaveError('');

        // Notify parent that scan is starting
        if (onScanStart) onScanStart();
        if (onScanStatusChange) onScanStatusChange(`Scanning ${row.subnet}.X (0-${row.max_host})...`);

        // Create an abort controller for this scan
        const controller = new AbortController();
        setScanAbortController(controller);

        try {
            const response = await api.post('/api/arp/scan', { subnet: row.subnet }, { signal: controller.signal });
            // Refresh the subnets list and computer specs
            await load();
            // Notify parent to refresh computer specs
            if (onScanComplete) await onScanComplete(response.data);
            // Reset scan loading state
            setIsScanLoading(false);
            setSaveError('');
        } catch (error) {
            // Don't show error if it was aborted by user
            if (error.name !== 'AbortError') {
                setSaveError(error.response?.data?.message || 'Scan failed.');
            }
        } finally {
            setIsScanLoading(false);
            setScanAbortController(null);
        }
    };

    const cancelScan = async () => {
        if (scanAbortController) {
            // Abort the fetch request on the client side
            scanAbortController.abort();

            // Also notify the backend to stop the scan
            try {
                await api.post('/api/arp/scan/cancel');
            } catch (error) {
                console.warn('Failed to notify backend of scan cancellation:', error);
            }
        }
    };

    const requestClose = () => {
        // Ignore while the discard confirmation is already being shown so the
        // modal's Escape handler cannot immediately re-trigger it.
        if (showDiscardConfirm) return;

        if (isDirty && !isSaving) {
            setShowDiscardConfirm(true);
            return;
        }

        onClose();
    };

    const handleDiscard = () => {
        setShowDiscardConfirm(false);
        onClose();
    };

    const handleFullScan = () => {
        // Full Scan uses the saved (persisted) routed-subnet configuration. If
        // there are unsaved edits in the form, require the user to save first so
        // the scan never silently runs against unsaved/stale values.
        if (isDirty) {
            setSaveError('Please save your changes before running a scan.');
            return;
        }
        setSaveError('');
        if (onFullScan) onFullScan();
    };

    const handleClearWhitelist = async () => {
        if (!window.confirm('Clear the entire whitelist? All computers will lose scan priority until they succeed again.')) {
            return;
        }

        setClearingWhitelist(true);
        try {
            const response = await api.post('/api/computers/clear-whitelist');
            window.alert(`Cleared ${response.data.cleared} computers from whitelist`);
            // Optional: trigger a toast/notification here if your app has one
        } catch (error) {
            console.error('Failed to clear whitelist', error);
        } finally {
            setClearingWhitelist(false);
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={requestClose} title="Scan" size="lg" headerAction={
                <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                        // TODO: put whitelist code here
                        // Visual placeholder only — no whitelist functionality yet.
                    }}
            <Modal isOpen={isOpen} onClose={requestClose} title="Full Scan" size="lg" headerAction={
                <button
                    className="flex items-center gap-2 bg-slate-100/80 border border-slate-200/60 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200/60 transition-colors whitespace-nowrap"
                    onClick={handleClearWhitelist}
                    disabled={clearingWhitelist}
                >
                    {clearingWhitelist ? 'Clearing…' : 'Clear Whitelist'}
                </button>
            }>
                <div className="space-y-5">
                    <p className="text-sm text-slate-600">
                        Scan all configured subnets and devices.
                    </p>

                    {isScanLoading && (
                        <div className="flex items-center gap-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl px-3 py-2.5 shadow-sm">
                            <div className="w-4 h-4 rounded-full border-2 border-blue-300 border-t-blue-600 animate-spin flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-blue-900 truncate">Subnet scan in progress...</p>
                                <p className="text-xs text-blue-700">Please wait while we probe the network for active hosts.</p>
                            </div>
                        </div>
                    )}

                    {saveError && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">{saveError}</div>
                    )}

                    {successMessage && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">{successMessage}</div>
                    )}

                    {isLoading ? (
                        <div className="flex items-center justify-center py-10 text-sm font-semibold text-slate-500">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-b-indigo-600" />
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2">
                                {subnets.length === 0 && (
                                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-400 text-center">
                                        No routed subnets configured yet.
                                    </div>
                                )}
                                {subnets.map((row) => (
                                    <div key={row.uid} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                                        <label className="flex items-center gap-2 cursor-pointer flex-shrink-0">
                                            <input
                                                type="checkbox"
                                                checked={row.enabled !== undefined ? row.enabled : true}
                                                onChange={() => toggleEnabled(row.uid)}
                                                disabled={isScanLoading}
                                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                            />
                                            <span className="text-xs text-slate-500 font-medium">Enabled</span>
                                        </label>
                                        <span className="flex-1 font-mono text-sm font-bold text-slate-800">{row.subnet}.X</span>
                                        <div className="flex items-center gap-2">
                                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Max</label>
                                            <input
                                                type="number"
                                                min={0}
                                                max={255}
                                                value={row.max_host}
                                                onChange={(e) => updateMaxHost(row.uid, e.target.value)}
                                                className="w-20 px-2.5 py-1.5 text-sm text-slate-800 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-lg font-mono outline-none"
                                            />
                                        </div>
                                        {isScanLoading ? (
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={cancelScan}
                                            >
                                                Cancel
                                            </Button>
                                        ) : (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => scanSubnet(row)}
                                                disabled={isDirty}
                                            >
                                                Scan Subnet
                                            </Button>
                                        )}
                                        <Button variant="danger" size="sm" onClick={() => removeRow(row.uid)}>Remove</Button>
                                    </div>
                                ))}
                            </div>

                            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Add Subnet</div>
                                    <span className="text-xs text-slate-400">Press Enter to add</span>
                                </div>
                                <div className="flex flex-wrap items-start gap-3">
                                    <div className="flex-1 min-w-48">
                                        <Input
                                            label="Subnet"
                                            value={newSubnet.subnet}
                                            onChange={handleSubnetInputChange}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addSubnet();
                                                }
                                            }}
                                            helperText="Enter the third octet, e.g. 39"
                                        />
                                    </div>
                                    <div className="w-32">
                                        <Input
                                            label="Max Host"
                                            type="number"
                                            min={0}
                                            max={255}
                                            value={newSubnet.max_host}
                                            onChange={(e) => setNewSubnet({ ...newSubnet, max_host: e.target.value })}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addSubnet();
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                                {addError && (
                                    <p className="text-xs text-rose-600 font-medium animate-fadeIn">{addError}</p>
                                )}
                            </div>

                            <p className="text-xs text-slate-400">
                                Example: <code className="font-mono">192.168.10.X</code> with max host{' '}
                                <code className="font-mono">55</code> scans 192.168.10.0 through 192.168.10.55.
                            </p>
                        </>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <Button onClick={handleSave} isLoading={isSaving} disabled={!isDirty}>Save</Button>
                        <Button
                            onClick={handleFullScan}
                            disabled={Boolean(fullScanActive || isScanLoading || isSaving)}
                            className={`transition-all font-semibold ${
                                Boolean(fullScanActive || isScanLoading)
                                    ? 'bg-slate-200 text-slate-500 border border-slate-300 shadow-none cursor-not-allowed'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200'
                            }`}
                        >
                            {Boolean(fullScanActive || isScanLoading) ? (
                                <span className="flex items-center gap-2">
                                    <svg className="w-4 h-4 animate-spin text-slate-500" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    <span>Scanning...</span>
                                </span>
                            ) : (
                                <span className="flex items-center gap-1.5">
                                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                    <span>Scan</span>
                                </span>
                            )}
                        </Button>
                    </div>
                </div>
            </Modal>

            {isOpen && showDiscardConfirm && (
                <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShowDiscardConfirm(false)}>
                    <div onClick={(e) => e.stopPropagation()} className="bg-white p-6 rounded-3xl shadow-xl max-w-md w-full border border-slate-200 space-y-4 text-center">
                        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-slate-900">Unsaved Changes</h3>
                            <p className="text-sm text-slate-500 mt-1 font-medium">Are you sure you want to exit without saving?</p>
                        </div>
                        <div className="flex items-center justify-center space-x-3 pt-2">
                            <Button variant="outline" onClick={() => setShowDiscardConfirm(false)}>Cancel / Keep Editing</Button>
                            <Button variant="danger" onClick={handleDiscard}>Exit Without Saving</Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
