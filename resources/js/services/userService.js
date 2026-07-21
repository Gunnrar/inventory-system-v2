const normalizeUser = (user) => ({ ...user, createdAt: user.created_at });

const request = async (url, options = {}) => {
    const response = await fetch(url, {
        headers: {
            Accept: 'application/json',
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
        },
        ...options,
    });

    if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const firstError = body.errors && Object.values(body.errors)[0]?.[0];
        throw new Error(firstError || body.message || 'Unable to complete the request.');
    }

    return response.status === 204 ? null : response.json();
};

export const userService = {
    async getUsers() {
        return (await request('/api/users')).map(normalizeUser);
    },
    async createUser(userData) {
        return normalizeUser(await request('/api/users', { method: 'POST', body: JSON.stringify(userData) }));
    },
    async updateUser(id, userData) {
        return normalizeUser(await request(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(userData) }));
    },
    async deleteUser(id) {
        return request(`/api/users/${id}`, { method: 'DELETE' });
    },
};
