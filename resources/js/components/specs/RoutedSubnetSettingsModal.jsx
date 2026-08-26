import React, { useState, useEffect, useCallback, useRef } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import api from '@/lib/api';

const SUBNET_PATTERN = /^\d{1,3}(\.\d{1,3}){2}$/;
const SUBNET_PREFIX = '192.168.';

// Stable client-side identity for rows that have not been persisted yet. New
// rows keep `id === null` (so the auto-save knows to POST them), so we need a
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
    const [subnets, setSubnetsState] = useState([]);
    const [newSubnet, setNewSubnet] = useState({ subnet: SUBNET_PREFIX, max_host: '255' });
    const [addError, setAddError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isScanLoading, setIsScanLoading] = useState(false);
    const [scanAbortController, setScanAbortController] = useState(null);
    const [clearingWhitelist, setClearingWhitelist] = useState(false);

    // Refs mirror `subnets` and the last-persisted snapshot so the auto-save
    // handlers always read the latest rows without relying on a re-render or a
    // stale closure (e.g. when an edit lands while a save is still in flight).
    const subnetsRef = useRef([]);
    const savedSubnetsRef = useRef([]);
    const saveInFlightRef = useRef(false);
    const saveQueuedRef = useRef(false);
    const saveTailRef = useRef(Promise.resolve());

    // Update the row list through this helper so the ref and state never drift.
    const commitSubnets = (updater) => {
        const next = typeof updater === 'function' ? updater(subnetsRef.current) : updater;
        subnetsRef.current = next;
        setSubnetsState(next);
    };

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
            subnetsRef.current = rows;
            setSubnetsState(rows);
            savedSubnetsRef.current = rows;
        } catch (error) {
            setSaveError(error.response?.data?.message || 'Unable to load routed subnets.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isOpen) {
            load();
        }
    }, [isOpen, load]);

    const updateMaxHost = (uid, value) => {
        commitSubnets((prev) => prev.map((row) => (row.uid === uid ? { ...row, max_host: value } : row)));
    };

    const toggleEnabled = (uid) => {
        commitSubnets((prev) => prev.map((row) => (row.uid === uid ? { ...row, enabled: !row.enabled } : row)));
        persistChanges();
    };

    const removeRow = (uid) => {
        commitSubnets((prev) => prev.filter((row) => row.uid !== uid));
        persistChanges();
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
        if (subnetsRef.current.some((row) => row.subnet === subnet)) {
            setAddError(`"${subnet}" is already configured.`);
            return;
        }
        commitSubnets((prev) => [...prev, { id: null, uid: newRowUid(), subnet, max_host: Number(newSubnet.max_host), enabled: true }]);
        setNewSubnet({ subnet: SUBNET_PREFIX, max_host: '255' });
        setAddError('');
        // Pressing Enter adds the row AND auto-saves it — there is no explicit
        // Save button anymore.
        persistChanges();
    };

    // Normalize the value used for dirty detection so a number (55) and the
    // string a number input produces ("55") are treated as the same value.
    const rowKey = (row) => `${row.id === null ? 'new' : row.id}|${row.subnet}|${String(row.max_host)}|${row.enabled !== undefined ? row.enabled : true}`;

    // True when `row` differs from its last-persisted counterpart. A row added
    // during this session has no saved counterpart yet, so it counts as dirty
    // until its POST succeeds.
    const isRowDirty = (row) => {
        const saved = savedSubnetsRef.current.find((s) => s.uid === row.uid || s.id === row.id);
        return !saved || rowKey(row) !== rowKey(saved);
    };

    const isDirty = () => subnetsRef.current.some(isRowDirty);

    // Client-side validation mirroring Store/UpdateRoutedSubnetRequest. Returns
    // false (and leaves an explainable message) so we never hit the API with
    // known-bad rows.
    const validateRows = (rows) => {
        for (const row of rows) {
            if (!isValidSubnet(row.subnet)) {
                setSaveError(`Invalid subnet prefix: ${row.subnet}`);
                return false;
            }
            if (!isValidMaxHost(row.max_host)) {
                setSaveError(`Maximum host for ${row.subnet} must be an integer from 0 to 255.`);
                return false;
            }
        }

        const seen = new Set();
        for (const row of rows) {
            if (seen.has(row.subnet)) {
                setSaveError(`Duplicate subnet: ${row.subnet}`);
                return false;
            }
            seen.add(row.subnet);
        }
        return true;
    };

        // Diff the current rows against the last-persisted snapshot and issue only
    // the API calls that are needed. Returns true when anything was written so
    // the caller can show the "Changes saved." confirmation.
    const syncToServer = async (rows) => {
        const previous = savedSubnetsRef.current;
        const currentIds = new Set(rows.map((row) => row.id).filter((id) => id !== null));
        const previousIds = new Set(previous.map((row) => row.id).filter((id) => id !== null));

        let changed = false;

        // Rows removed since the last save (identified by their persisted id,
        // not the uid).
        for (const id of previousIds) {
            if (!currentIds.has(id)) {
                await api.delete(`/api/routed-subnets/${id}`);
                changed = true;
            }
        }

        // Brand-new rows. POST returns the created row, so capture the real id
        // while keeping the client-side uid as the stable React key.
        const idsByUid = new Map();
        for (const row of rows) {
            if (row.id !== null) continue;
            const response = await api.post('/api/routed-subnets', {
                subnet: row.subnet,
                max_host: Number(row.max_host),
                enabled: row.enabled !== undefined ? row.enabled : true,
            });
            idsByUid.set(row.uid, response.data.id);
            changed = true;
        }

        // Existing rows whose max host / enabled flag changed. Unchanged rows
        // are skipped to keep the auto-save traffic minimal.
        for (const row of rows) {
            if (row.id === null) continue;
            const saved = previous.find((s) => s.uid === row.uid || s.id === row.id);
            if (saved && rowKey(row) === rowKey(saved)) continue;
            await api.put(`/api/routed-subnets/${row.id}`, {
                subnet: row.subnet,
                max_host: Number(row.max_host),
                enabled: row.enabled !== undefined ? row.enabled : true,
            });
            changed = true;
        }

        if (!changed) return false;

        // Update the last-persisted snapshot in memory instead of reloading the
        // list. Reloading would clobber edits that landed while this save was in
        // flight; patching keeps the snapshot exactly in sync with what we just
        // wrote.
        const persisted = rows.map((row) => ({
            ...row,
            id: row.id !== null ? row.id : idsByUid.get(row.uid),
            max_host: Number(row.max_host),
            enabled: row.enabled !== undefined ? row.enabled : true,
        }));
        savedSubnetsRef.current = persisted;

        // Patch the real ids back into the row list. Only touch rows that still
        // exist — any change made during this save must be preserved for the
        // next queued pass to pick up.
        commitSubnets((prev) => prev.map((row) => (
            row.id === null && idsByUid.has(row.uid) ? { ...row, id: idsByUid.get(row.uid) } : row
        )));

        return true;
    };

    // Serializable auto-save: only one sync runs at a time. If another edit
    // lands while a sync is in flight it is queued and flushed immediately
    // after, so e.g. a subnet added mid-save can never be POSTed twice. Every
    // caller receives a promise that resolves once the save (and any queued
    // follow-up) has finished.
    const persistChanges = () => {
        if (saveInFlightRef.current) {
            saveQueuedRef.current = true;
            return saveTailRef.current;
        }

        saveInFlightRef.current = true;
        setIsSaving(true);
        setSaveError('');
        setSuccessMessage('');

        const run = (async () => {
            try {
                do {
                    saveQueuedRef.current = false;
                    const rows = subnetsRef.current;
                    if (!validateRows(rows)) return false;
                    const changed = await syncToServer(rows);
                    if (changed) setSuccessMessage('Changes saved.');
                } while (saveQueuedRef.current);
                return true;
            } catch (error) {
                const errors = error.response?.data?.errors;
                const message = errors
                    ? Object.values(errors).flat().join(' ')
                    : (error.response?.data?.message || 'Unable to save routed subnet configuration.');
                setSaveError(message);
                return false;
            } finally {
                setIsSaving(false);
                saveInFlightRef.current = false;
                saveTailRef.current = Promise.resolve();
            }
        })();

        saveTailRef.current = run;
        return run;
    };

    const scanSubnet = async (row) => {
        // Auto-save any pending edits first so the scan always runs against the
        // copy that is actually persisted in the database.
        if (isDirty()) {
            const saved = await persistChanges();
            if (!saved) return;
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

    const requestClose = async () => {
        // Everything auto-saves, so closing flushes any pending edits first
        // (e.g. a max host that is still focused/being typed). If the save
        // fails, keep the modal open so the error stays visible.
        if (isDirty()) {
            const saved = await persistChanges();
            if (!saved) return;
        }
        // Wait for any save still in flight before tearing the modal down.
        await saveTailRef.current;
        onClose();
    };

    const handleFullScan = async () => {
        // Full Scan uses the persisted routed-subnet configuration, so flush
        // pending edits first — otherwise the scan could run against stale
        // unsaved values from the form.
        if (isDirty()) {
            const saved = await persistChanges();
            if (!saved) return;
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
                                                onBlur={() => persistChanges()}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        e.target.blur();
                                                    }
                                                }}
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
                                        ) : isRowDirty(row) ? (
                                            // While a row has unsaved edits (e.g. the max host is
                                            // being typed), the Scan button becomes a Save button.
                                            <Button
                                                size="sm"
                                                onClick={persistChanges}
                                                isLoading={isSaving}
                                            >
                                                Save
                                            </Button>
                                        ) : (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => scanSubnet(row)}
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
                        <Button
                            onClick={handleFullScan}
                            disabled={Boolean(fullScanActive || isScanLoading || isSaving)}
                            className={`transition-all font-semibold ${Boolean(fullScanActive || isScanLoading)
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

            </>
    );
}
