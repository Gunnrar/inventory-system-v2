import api from "./api";

export async function getEmployees() {
    const { data } = await api.get("/api/employees");
    return data;
}

export async function createEmployee({ name, department_id, mac_address }) {
    await api.get("/sanctum/csrf-cookie");
    const { data } = await api.post("/api/employees", { name, department_id, mac_address });
    return data;
}

export async function updateEmployee(id, { name, department_id, mac_address }) {
    await api.get("/sanctum/csrf-cookie");
    const { data } = await api.put(`/api/employees/${id}`, { name, department_id, mac_address });
    return data;
}

export async function deleteEmployee(id) {
    await api.delete(`/api/employees/${id}`);
}