import React from 'react';
import { TextIcon, PALETTE_COLORS } from '../MapIcons';

export default function TextBoxModal({
    editingTextModal,
    setEditingTextModal,
    inputLabelText,
    setInputLabelText,
    textColor,
    setTextColor,
    textFontSize,
    setTextFontSize,
    handleSaveTextBoxModal,
}) {
    if (!editingTextModal) return null;

    return (
        <div onClick={() => setEditingTextModal(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white p-6 rounded-3xl shadow-xl max-w-md w-full border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                        <TextIcon className="w-5 h-5 text-indigo-600" />
                        <span>{editingTextModal.id ? 'Edit Room Label' : 'Add Room Text Box'}</span>
                    </h3>
                    <button
                        onClick={() => setEditingTextModal(null)}
                        className="text-slate-400 hover:text-slate-600 font-bold"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-3 text-xs font-bold text-slate-700">
                    <div>
                        <label className="block text-slate-500 mb-1">Room Label Text:</label>
                        <input
                            type="text"
                            value={inputLabelText}
                            onChange={(e) => setInputLabelText(e.target.value)}
                            placeholder="e.g. Finance Department, Meeting Room A..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-extrabold text-slate-800"
                        />
                    </div>

                    <div>
                        <label className="block text-slate-500 mb-1">Text Color:</label>
                        <div className="flex items-center space-x-2">
                            {PALETTE_COLORS.map(pc => (
                                <button
                                    key={pc.color}
                                    onClick={() => setTextColor(pc.color)}
                                    style={{ backgroundColor: pc.color }}
                                    className={`w-6 h-6 rounded-full cursor-pointer transition-all border ${
                                        textColor === pc.color ? 'ring-2 ring-indigo-500 scale-110 border-white' : 'border-slate-200 opacity-80'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-slate-500 mb-1">Font Size:</label>
                        <div className="flex items-center space-x-2">
                            {[
                                { label: 'Small (12px)', val: 12 },
                                { label: 'Med (16px)', val: 16 },
                                { label: 'Large (22px)', val: 22 },
                                { label: 'Title (30px)', val: 30 },
                            ].map(fs => (
                                <button
                                    key={fs.val}
                                    onClick={() => setTextFontSize(fs.val)}
                                    className={`px-2.5 py-1 rounded-xl text-xs font-extrabold cursor-pointer transition-all border ${
                                        textFontSize === fs.val
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-slate-50 text-slate-600 border-slate-200'
                                    }`}
                                >
                                    {fs.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                    <button
                        onClick={() => setEditingTextModal(null)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-extrabold cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSaveTextBoxModal}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black cursor-pointer shadow-sm"
                    >
                        Save Text Box
                    </button>
                </div>
            </div>
        </div>
    );
}
