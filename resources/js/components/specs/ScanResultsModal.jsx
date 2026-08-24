import React from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

// Scan-result modal (used by the single-IP remote scan flow; the Full Scan
// ARP flow no longer opens it).
export default function ScanResultsModal({
    isOpen,
    onClose,
    scanType,
    scanSource,
    isScanLoading,
    fullScanError,
    scanError,
    scanOutput,
    scanRanAt,
    onRunAgain,
}) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Scan Results">
            <div className="space-y-4">
                <p className="text-sm text-slate-600">
                    {scanType === 'arp'
                        ? <>Results from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">arp -a</code> scanner service.</>
                        : <>Results from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">SSH remote scan</code> for <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">{scanSource || 'target'}</code>.</>
                    }
                </p>
                {isScanLoading && !fullScanError ? (
                    <div className="flex items-center justify-center gap-3 py-12 text-sm font-semibold text-slate-500">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-b-indigo-600" />
                        {scanType === 'arp' ? 'Running ARP scan...' : 'Connecting via SSH and gathering computer specifications...'}
                    </div>
                ) : fullScanError ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">{fullScanError}</div>
                ) : scanError ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">{scanError}</div>
                ) : (
                    <>
                        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-6 text-cyan-400">{scanOutput}</pre>
                        <div className="flex justify-between items-center text-[11px] font-medium text-slate-400">
                            {scanSource && <span>Source: <code className="font-mono text-slate-600 uppercase">{scanSource}</code></span>}
                            {scanRanAt && <span>Retrieved {new Date(scanRanAt).toLocaleString()}</span>}
                        </div>
                    </>
                )}
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>Close</Button>
                    <Button onClick={onRunAgain} isLoading={isScanLoading}>Run again</Button>
                </div>
            </div>
        </Modal>
    );
}