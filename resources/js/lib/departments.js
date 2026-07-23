import api from "./api";

export async function getDepartments() {
    const { data } = await api.get("/api/departments");
    return data;
}

export async function createDepartment({ name }) {
    const { data } = await api.post("/api/departments", { name });
    return data;
}

export async function updateDepartment(id, { name }) {
    const { data } = await api.put(`/api/departments/${id}`, { name });
    return data;
}

export async function deleteDepartment(id) {
    await api.delete(`/api/departments/${id}`);
}