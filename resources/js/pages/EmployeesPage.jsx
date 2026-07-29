import React, { useState, useMemo } from "react";
import { useEmployees } from "@/hooks/useEmployees";
import EmployeesHeader from "@/components/employees/EmployeesHeader";
import EmployeesToolbar from "@/components/employees/EmployeesToolbar";
import EmployeesTable from "@/components/employees/EmployeesTable";

export default function EmployeesPage() {
    const { employees, loading } = useEmployees();
    const [search, setSearch] = useState("");

    const filteredEmployees = useMemo(() => {
        if (!search.trim()) return employees;
        const q = search.toLowerCase();
        return employees.filter(
            (e) =>
                e.name.toLowerCase().includes(q) ||
                e.department?.name?.toLowerCase().includes(q)
        );
    }, [employees, search]);

    return (
        <>
            <EmployeesHeader total={employees.length} />

            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden mt-4">
                <EmployeesToolbar
                    search={search}
                    onSearchChange={setSearch}
                />
                <EmployeesTable
                    employees={filteredEmployees}
                    loading={loading}
                />
            </div>
        </>
    );
}