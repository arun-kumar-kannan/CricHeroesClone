import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getCurrentUser, logoutUser } from '../services/authService';
import { setAccessToken, clearAccessToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = localStorage.getItem('accessToken');

    if (!token) {
      setIsLoading(false);
      return () => {
        mounted = false;
      };
    }

    getCurrentUser()
      .then((currentUser) => {
        if (!mounted) return;
        setUser(currentUser);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (!mounted) return;
        clearAccessToken();
        setUser(null);
        setIsAuthenticated(false);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback((session) => {
    const { accessToken, user: nextUser } = session || {};
    if (accessToken) setAccessToken(accessToken);
    setUser(nextUser ?? null);
    setIsAuthenticated(Boolean(nextUser));
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  const setRole = (role) => setUser((u) => (u ? { ...u, role } : u));

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout, setRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
