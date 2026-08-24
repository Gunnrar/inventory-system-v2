import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '@/lib/api';

export default function useReportsData() {
    const [computers, setComputers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [compRes, deptRes, empRes, prodRes] = await Promise.all([
                api.get('/api/computer-specs'),
                api.get('/api/departments'),
                api.get('/api/employees'),
                api.get('/api/products')
            ]);
            setComputers(compRes.data || []);
            setDepartments(deptRes.data || []);
            setEmployees(empRes.data || []);
            setProducts(prodRes.data || []);
        } catch (error) {
            console.error('Error loading reports data:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const totalComputers = computers.length;
    const totalAssignedPCs = computers.filter(c => c.employee_id || c.employee_name || c.username).length;
    const totalEmployees = employees.length;
    const totalDepartments = departments.length;
    const totalProducts = products.length;

    // Department Breakdown
    const deptStats = useMemo(() => {
        const counts = {};
        computers.forEach(c => {
            const dept = c.employee_department || c.department || 'Unassigned';
            counts[dept] = (counts[dept] || 0) + 1;
        });
        return Object.entries(counts).map(([name, count]) => ({
            name,
            count,
            percentage: totalComputers > 0 ? Math.round((count / totalComputers) * 100) : 0
        })).sort((a, b) => b.count - a.count);
    }, [computers, totalComputers]);

    // Hardware Products Breakdown Per Type (Excludes BIOS and OS)
    const productTypeStats = useMemo(() => {
        const counts = {};
        const assignments = {};
        const excludedTypes = ['BIOS', 'OS', 'OPERATING SYSTEM', 'OPERATING_SYSTEM'];

        products.forEach(p => {
            const typeName = (p.type || 'Other').toUpperCase();
            if (excludedTypes.includes(typeName)) return;
            counts[typeName] = (counts[typeName] || 0) + 1;
            assignments[typeName] = (assignments[typeName] || 0) + (p.product_assignments_count || 0);
        });

        const coreTypes = ['MONITOR', 'STORAGE', 'RAM', 'GPU', 'CPU', 'MOTHERBOARD'];
        const allTypes = Array.from(new Set([...coreTypes, ...Object.keys(counts)]))
            .filter(type => !excludedTypes.includes(type.toUpperCase()))
            .sort();

        return allTypes.map(type => {
            const count = counts[type] || 0;
            const assigned = assignments[type] || 0;
            return {
                type: type.charAt(0) + type.slice(1).toLowerCase(),
                modelCount: count,
                assignedUnits: assigned,
                percentage: totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0,
            };
        });
    }, [products, totalProducts]);

    // Monitors Breakdown
    const monitorCount = useMemo(() => {
        let count = 0;
        computers.forEach(c => {
            const assignments = c.product_assignments || [];
            const monitors = assignments.filter(a => a.product?.type?.toLowerCase() === 'monitor');
            count += monitors.length;
        });
        return count;
    }, [computers]);

    return {
        computers,
        departments,
        employees,
        products,
        isLoading,
        totalComputers,
        totalAssignedPCs,
        totalEmployees,
        totalDepartments,
        totalProducts,
        deptStats,
        productTypeStats,
        monitorCount,
    };
}