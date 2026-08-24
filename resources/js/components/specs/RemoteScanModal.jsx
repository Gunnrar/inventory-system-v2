import React from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

// Manual single-IP scan modal ("Scan Individual IP").
export default function RemoteScanModal({
    isOpen,
    onClose,
    remoteForm,
    onRemoteFormChange,
    remoteScanError,
    isRemoteScanning,
    onSubmit,
}) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Scan Individual IP">
            <div className="space-y-5">
                <p className="text-sm text-slate-600">
                    Scan a specific computer by IP address.
                </p>

                {remoteScanError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
                        {remoteScanError}
                    </div>
                )}

                <div className="space-y-4">
                    <div>
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                            IP Address <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={remoteForm.ip}
                            onChange={(e) => onRemoteFormChange({ ...remoteForm, ip: e.target.value })}
                            placeholder="e.g. 192.168.1.100"
                            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm font-mono font-bold text-slate-800 outline-none placeholder-slate-300"
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={onSubmit} isLoading={isRemoteScanning}>
                        Scan
                    </Button>
                </div>
            </div>
        </Modal>
    );
}