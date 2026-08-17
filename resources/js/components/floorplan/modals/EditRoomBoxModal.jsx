import React from 'react';
import Modal from '../../ui/Modal';
import Input from '../../ui/Input';
import Button from '../../ui/Button';

export default function EditRoomBoxModal({
    editingBoxModal,
    setEditingBoxModal,
    departments = [],
    handleSaveBoxModal,
}) {
    if (!editingBoxModal) return null;

    return (
        <Modal
            isOpen={Boolean(editingBoxModal)}
            onClose={() => setEditingBoxModal(null)}
            title="Edit Transparent Room Box"
            maxWidth="max-w-md"
        >
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveBoxModal(editingBoxModal);
                }}
                className="space-y-4"
            >
                <div>
                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">
                        Room Name
                    </label>
                    <Input
                        type="text"
                        value={editingBoxModal.name}
                        onChange={(e) =>
                            setEditingBoxModal({ ...editingBoxModal, name: e.target.value })
                        }
                        placeholder="e.g. Marketing Room, Server Room..."
                        required
                    />
                </div>

                <div>
                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">
                        Department / Category
                    </label>
                    <select
                        value={editingBoxModal.category || (departments[0]?.name || 'Workspace')}
                        onChange={(e) =>
                            setEditingBoxModal({ ...editingBoxModal, category: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                        {departments.map((dept) => (
                            <option key={dept.id} value={dept.name}>
                                {dept.name}
                            </option>
                        ))}
                        {departments.length === 0 && (
                            <>
                                <option value="Workspace">Workspace</option>
                                <option value="Executive">Executive</option>
                                <option value="Engineering">Engineering</option>
                                <option value="Conference">Conference</option>
                            </>
                        )}
                    </select>
                </div>

                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                    <Button variant="secondary" onClick={() => setEditingBoxModal(null)}>
                        Cancel
                    </Button>
                    <Button variant="primary" type="submit">
                        Save Box
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
