import { useEffect, useState, useCallback } from "react";
import {
    getEmployees,
    createEmployee,
    updateEmployee,
    deleteEmployee,
} from "@/lib/employees";

export function useEmployees() {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);

    const load = useCallback(() => {
        setLoading(true);
        return getEmployees()
            .then(setEmployees)
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    async function create(payload) {
        const newEmployee = await createEmployee(payload);
        setEmployees((prev) => [...prev, newEmployee]);
        return newEmployee;
    }

    async function update(id, payload) {
        const updated = await updateEmployee(id, payload);
        setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        return updated;
    }

    async function remove(id) {
        await deleteEmployee(id);
        setEmployees((prev) => prev.filter((e) => e.id !== id));
    }

    return { employees, loading, reload: load, create, update, remove };
}