import { useEffect, useState, useCallback } from "react";
import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from "@/lib/departments";

/**
 * useDepartments
 * Owns fetching + create/update/delete for departments, and keeps local
 * state in sync with the server without needing a full refetch after
 * every mutation. Components using this hook stay purely presentational.
 */
export function useDepartments() {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);

    const load = useCallback(() => {
        setLoading(true);
        return getDepartments()
            .then(setDepartments)
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    async function create({ name }) {
        const newDept = await createDepartment({ name });
        setDepartments((prev) => [...prev, newDept]);
        return newDept;
    }

    async function update(id, { name }) {
        const updated = await updateDepartment(id, { name });
        setDepartments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        return updated;
    }

    async function remove(id) {
        await deleteDepartment(id);
        setDepartments((prev) => prev.filter((d) => d.id !== id));
    }

    return { departments, loading, reload: load, create, update, remove };
}