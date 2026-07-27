import { useEffect, useState } from "react";
import { getComputerSpecs } from "@/lib/computerSpecs";

/**
 * Read-only list of computer specs, used to populate the "select an
 * existing MAC address" dropdown in the employee form.
 */
export function useMacAddressOptions() {
    const [specs, setSpecs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getComputerSpecs()
            .then(setSpecs)
            .finally(() => setLoading(false));
    }, []);

    return { specs, loading };
}