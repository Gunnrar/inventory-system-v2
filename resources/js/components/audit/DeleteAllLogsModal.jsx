import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';

export default function DeleteAllLogsModal({ isOpen, onClose, onConfirm, deleting }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Clear All Audit Logs" size="sm">
            <div className="space-y-4">
                <p className="text-sm text-slate-600">
                    This will permanently delete every audit log entry. This action cannot be undone.
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose} disabled={deleting}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={onConfirm} isLoading={deleting}>
                        Delete All
                    </Button>
                </div>
            </div>
        </Modal>
    );
}