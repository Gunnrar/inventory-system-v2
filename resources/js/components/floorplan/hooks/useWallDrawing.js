import { useState, useRef } from 'react';
import api from '@/lib/api';

export default function useWallDrawing({
    canEdit,
    currentZone,
    fetchData,
    setSaving,
}) {
    // Sandbox Builder Tools: 'select' (Workstation Drag & Place) | 'pen' (Draw Wall Lines) | 'text' (Room Text Box)
    const [builderTool, setBuilderTool] = useState('select');
    const [penColor, setPenColor] = useState('#0f172a');
    const [penWidth, setPenWidth] = useState(4);

    // Interactive Wall Line Drawing State
    const [drawingLineStart, setDrawingLineStart] = useState(null);
    const [drawingLineCurrent, setDrawingLineCurrent] = useState(null);
    const drawingLineStartRef = useRef(null);

    // Text Box Tool Options
    const [textColor, setTextColor] = useState('#0f172a');
    const [textFontSize, setTextFontSize] = useState(16);
    const [editingTextModal, setEditingTextModal] = useState(null);
    const [inputLabelText, setInputLabelText] = useState('');

    // Save or Update Text Box Modal Label
    const handleSaveTextBoxModal = async () => {
        if (!canEdit || !editingTextModal) return;
        const textContent = inputLabelText.trim() || 'Room Label';
        const payload = {
            text: textContent,
            color: textColor,
            fontSize: textFontSize,
        };

        if (setSaving) setSaving(true);
        try {
            if (editingTextModal.id) {
                await api.put(`/api/floor-plan-elements/${editingTextModal.id}`, {
                    label: JSON.stringify(payload),
                });
            } else {
                await api.post('/api/floor-plan-elements', {
                    type: 'text',
                    label: JSON.stringify(payload),
                    x: Math.round(editingTextModal.x),
                    y: Math.round(editingTextModal.y),
                    width: 10,
                    height: 4,
                    rotation: 0,
                    zone: currentZone,
                });
            }
            if (fetchData) await fetchData(false);
            setEditingTextModal(null);
            setInputLabelText('');
        } catch (err) {
            console.error('Failed to save text box element:', err);
        } finally {
            if (setSaving) setSaving(false);
        }
    };

    return {
        builderTool,
        setBuilderTool,
        penColor,
        setPenColor,
        penWidth,
        setPenWidth,
        drawingLineStart,
        setDrawingLineStart,
        drawingLineCurrent,
        setDrawingLineCurrent,
        drawingLineStartRef,
        textColor,
        setTextColor,
        textFontSize,
        setTextFontSize,
        editingTextModal,
        setEditingTextModal,
        inputLabelText,
        setInputLabelText,
        handleSaveTextBoxModal,
    };
}
