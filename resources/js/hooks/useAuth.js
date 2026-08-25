import { useState, useEffect } from 'react';
import { login, getUser, logout } from '@/lib/auth';

export default function useAuth() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [loginError, setLoginError] = useState('');
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        getUser()
            .then((data) => {
                setIsLoggedIn(true);
                setCurrentUser(data ?? null);
            })
            .catch(() => setIsLoggedIn(false))
            .finally(() => setCheckingAuth(false));
    }, []);

    const handleLogin = async ({ username, password }) => {
        setLoginError('');
        try {
            const data = await login({ username, password });
            setIsLoggedIn(true);
            setCurrentUser(data ?? null);
        } catch (err) {
            const message =
                err.response?.data?.message ||
                (err.response?.status === 401 ? 'Invalid username or password.' : 'Something went wrong. Please try again.');
            setLoginError(message);
            throw err;
        }
    };

    const handleLogout = async (onComplete) => {
        try {
            await logout();
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoggedIn(false);
            setCurrentUser(null);
            setLoginError('');
            onComplete?.();
        }
    };

    return { isLoggedIn, checkingAuth, loginError, currentUser, handleLogin, handleLogout };
}