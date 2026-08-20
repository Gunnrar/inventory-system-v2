import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';

const DEFAULT_FILTERS = {
    user_id: '',
    action: '',
    entity_type: '',
    date_from: '',
    date_to: '',
    search: '',
};

export default function useAuditLogs({ enabled }) {
    const [logs, setLogs] = useState([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [loading, setLoading] = useState(true);
    const [filterOptions, setFilterOptions] = useState({ users: [], actions: [], entity_types: [] });
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [page, setPage] = useState(1);
    const [deleting, setDeleting] = useState(false);

    const fetchFilterOptions = useCallback(async () => {
        try {
            const { data } = await api.get('/api/audit-logs/filters');
            setFilterOptions(data);
        } catch (err) {
            console.error('Failed to load audit filter options', err);
        }
    }, []);

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, per_page: 15 };
            Object.entries(filters).forEach(([key, value]) => {
                if (value) params[key] = value;
            });

            const { data } = await api.get('/api/audit-logs', { params });
            setLogs(data.data);
            setMeta({
                current_page: data.current_page,
                last_page: data.last_page,
                total: data.total,
                from: data.from,
                to: data.to,
            });
        } catch (err) {
            console.error('Failed to load audit logs', err);
        } finally {
            setLoading(false);
        }
    }, [page, filters]);

    useEffect(() => {
        if (enabled) fetchFilterOptions();
    }, [enabled, fetchFilterOptions]);

    useEffect(() => {
        if (enabled) fetchLogs();
    }, [enabled, fetchLogs]);

    const updateFilter = (key, value) => {
        setPage(1);
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => {
        setPage(1);
        setFilters(DEFAULT_FILTERS);
    };

    const exportLogs = async () => {
        const params = {};
        Object.entries(filters).forEach(([key, value]) => {
            if (value) params[key] = value;
        });

        const response = await api.get('/api/audit-logs/export', { params, responseType: 'blob' });

        const contentDisposition = response.headers['content-disposition'];
        let filename = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
        if (contentDisposition) {
            const match = contentDisposition.match(/filename="?([^"]+)"?/);
            if (match) filename = match[1];
        }

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    };

    const deleteAll = async () => {
        setDeleting(true);
        try {
            await api.delete('/api/audit-logs');
            setPage(1);
            await fetchLogs();
        } finally {
            setDeleting(false);
        }
    };

    return {
        logs,
        meta,
        loading,
        filterOptions,
        filters,
        page,
        setPage,
        updateFilter,
        clearFilters,
        exportLogs,
        deleteAll,
        deleting,
    };
}