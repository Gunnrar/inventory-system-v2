import { useEffect, useState } from "react";
import { getDepartments } from "@/lib/departments";

/**
 * Read-only list of departments, used to populate the department
 * dropdown in the employee form. Separate from useDepartments (which
 * owns full CRUD) since this hook only ever needs to read.
 */
export function useDepartmentOptions() {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getDepartments()
            .then(setDepartments)
            .finally(() => setLoading(false));
    }, []);

    return { departments, loading };
}