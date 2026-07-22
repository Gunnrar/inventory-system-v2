import api from "./api";

export async function login({ username, password }) {
    await api.get("/sanctum/csrf-cookie");
    const { data } = await api.post("/api/login", { username, password });
    return data.user;
}
