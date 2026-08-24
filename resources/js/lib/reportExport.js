import api from '@/lib/api';

// Export a client-built CSV of the (already filtered) computer list
export function exportAuditReportCsv(filteredComputers) {
    const headers = [
        'Computer Name', 'IP Address', 'MAC Address', 'User', 'Department',
        'CPU Processor', 'GPU Graphics', 'RAM Count', 'Storage Drives', 'Operating System', 'Monitor', 'Last Updated'
    ];

    const rows = filteredComputers.map(c => {
        const assignments = c.product_assignments || [];
        const monitor = assignments.find(a => a.product?.type?.toLowerCase() === 'monitor');
        return [
            c.computer_name || 'N/A',
            c.ip_address || 'N/A',
            c.mac_address || 'N/A',
            c.employee_name || c.username || 'Unassigned',
            c.employee_department || c.department || 'Unassigned',
            c.cpu_name || 'N/A',
            c.gpu_name || 'N/A',
            c.ram_capacity || 0,
            c.storage_capacity || 0,
            c.os_name || 'N/A',
            c.monitor_name || monitor?.product?.name || 'N/A',
            c.updated_at ? new Date(c.updated_at).toLocaleString() : 'N/A'
        ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' +
        [headers.join(','), ...rows.map(r => r.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `inventory_audit_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Export the server-generated XLSX report, optionally filtered by department
export async function exportComputerSpecsXlsx(selectedDept) {
    try {
        const params = {};
        if (selectedDept && selectedDept !== 'All') {
            params.department = selectedDept;
        }
        const response = await api.get('/api/computer-specs/export', {
            params,
            responseType: 'blob',
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const a = document.createElement('a');
        a.href = url;

        const contentDisposition = response.headers['content-disposition'];
        let filename = 'computer_specifications.xlsx';
        if (contentDisposition) {
            const match = contentDisposition.match(/filename="?([^"]+)"?/);
            if (match) {
                filename = match[1];
            }
        }

        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Export failed:', error);
    }
}