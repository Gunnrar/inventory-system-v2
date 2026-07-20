
const LOCAL_STORAGE_KEY = 'ga_inventory_users';

// Seed data
const defaultUsers = [
    {
        id: '1',
        name: 'Jane Doe',
        email: 'jane.doe@example.com',
        role: 'IT Administrator',
        status: 'Active',
        createdAt: '2026-06-15T08:30:00Z'
    },
    {
        id: '2',
        name: 'John Smith',
        email: 'john.smith@example.com',
        role: 'IT Support Staff',
        status: 'Active',
        createdAt: '2026-07-01T10:15:00Z'
    },
    {
        id: '3',
        name: 'Alice Johnson',
        email: 'alice.johnson@example.com',
        role: 'IT Support Staff',
        status: 'Inactive',
        createdAt: '2026-07-10T14:45:00Z'
    },
    {
        id: '4',
        name: 'Bob Wilson',
        email: 'bob.wilson@example.com',
        role: 'IT Administrator',
        status: 'Active',
        createdAt: '2026-07-19T09:00:00Z'
    }
];

// Helper to get users from localStorage
const getStoredUsers = () => {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultUsers));
        return defaultUsers;
    }
    try {
        return JSON.parse(data);
    } catch (e) {
        console.error('Error parsing stored users, resetting to default', e);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultUsers));
        return defaultUsers;
    }
};

// save users to localStorage delete after
const saveStoredUsers = (users) => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(users));
};

// simulate network latency delete after
const delay = (ms = 400) => new Promise(resolve => setTimeout(resolve, ms));

export const userService = {
    /**
     * Fetch all users
     */
    async getUsers() {
        await delay();
        return [...getStoredUsers()];
    },

    /**
     * Create a new user
     */
    async createUser(userData) {
        await delay();
        const users = getStoredUsers();
        
        // Simple client-side duplicate email check (simulates database constraint)
        const emailExists = users.some(u => u.email.toLowerCase() === userData.email.toLowerCase());
        if (emailExists) {
            throw new Error(`Email ${userData.email} is already in use.`);
        }

        const newUser = {
            id: Date.now().toString(),
            name: userData.name,
            email: userData.email,
            role: userData.role || 'IT Support Staff',
            status: userData.status || 'Active',
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        saveStoredUsers(users);
        return newUser;
    },

    /**
     * Update an existing user
     */
    async updateUser(id, userData) {
        await delay();
        const users = getStoredUsers();
        const index = users.findIndex(u => u.id === id);
        
        if (index === -1) {
            throw new Error('User not found.');
        }

        // Email duplicate check excluding current user
        const emailExists = users.some(u => u.id !== id && u.email.toLowerCase() === userData.email.toLowerCase());
        if (emailExists) {
            throw new Error(`Email ${userData.email} is already in use.`);
        }

        const updatedUser = {
            ...users[index],
            name: userData.name,
            email: userData.email,
            role: userData.role,
            status: userData.status
        };

        users[index] = updatedUser;
        saveStoredUsers(users);
        return updatedUser;
    },

    /**
     * Delete a user
     */
    async deleteUser(id) {
        await delay();
        const users = getStoredUsers();
        const filteredUsers = users.filter(u => u.id !== id);
        
        if (users.length === filteredUsers.length) {
            throw new Error('User not found.');
        }

        saveStoredUsers(filteredUsers);
        return { success: true, deletedId: id };
    }
};
