import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        // Skip auth check if we're on the login page to prevent loops
        if (window.location.pathname === '/login') {
            setLoading(false);
            setUser(null);
            return;
        }
        
        try {
            // Create a timeout promise
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('Auth check timeout')), 5000);
            });
            
            // Race between the API call and timeout
            const response = await Promise.race([
                api.get('/auth/me'),
                timeoutPromise
            ]);
            
            if (response && response.data && response.data.user) {
                setUser(response.data.user);
            } else {
                setUser(null);
            }
        } catch (error) {
            // Silently fail - user is not authenticated
            // This is expected when user is not logged in or request times out
            console.debug('Auth check failed (expected if not logged in):', error.message);
            setUser(null);
        } finally {
            // Always set loading to false, even if there was an error or timeout
            setLoading(false);
        }
    };

    const login = async (username, password) => {
        const response = await api.post('/auth/login', { username, password });
        setUser(response.data.user);
        return response.data;
    };

    const logout = async () => {
        await api.post('/auth/logout');
        setUser(null);
    };

    const value = {
        user,
        loading,
        login,
        logout,
        checkAuth,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin' || user?.role === 0,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
