import api from "./api";

export async function login({ username, password }) {
    await api.get("/sanctum/csrf-cookie");
    const { data } = await api.post("/api/login", { username, password });
    return data.user;
}

export async function logout() {
    await api.post("/api/logout");
}

export async function getUser() {
    const { data } = await api.get("/api/user");
    return data.user;
}


