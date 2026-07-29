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

export const departmentService = {
    async getDepartments() {
        return request('/api/departments');
    },
};
