import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(() => !!localStorage.getItem('access_token'));

  const clearSession = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setAccessToken(null);
    setUser(null);
  }, []);

  const fetchUserProfile = useCallback(async () => {
    try {
      const profile = await api.get('auth/profile/');
      setUser(profile);
      return profile;
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (accessToken) {
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, [accessToken, fetchUserProfile]);

  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      setLoading(false);
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [clearSession]);

  const login = useCallback(async (username, password) => {
    try {
      const data = await api.post('auth/login/', { username, password });
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);
      setLoading(true);
      setAccessToken(data.access);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, []);

  const googleLogin = useCallback(async (authData) => {
    try {
      const payload =
        typeof authData === 'string'
          ? { credential: authData }
          : { access_token: authData.access_token };

      const data = await api.post('auth/google/', payload);
      localStorage.setItem('access_token', data.tokens.access);
      localStorage.setItem('refresh_token', data.tokens.refresh);
      setLoading(true);
      setAccessToken(data.tokens.access);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, []);

  const register = useCallback(async (userData) => {
    try {
      const data = await api.post('auth/register/', userData);
      localStorage.setItem('access_token', data.tokens.access);
      localStorage.setItem('refresh_token', data.tokens.refresh);
      setLoading(true);
      setAccessToken(data.tokens.access);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, []);

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('refresh_token');
    if (refresh) {
      try {
        await api.post('auth/logout/', { refresh });
      } catch {
        // Ignore network errors when invalidating session client-side
      }
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      googleLogin,
      register,
      logout,
      refreshProfile: fetchUserProfile,
      isAuthenticated: !!user,
    }),
    [user, loading, login, googleLogin, register, logout, fetchUserProfile]
  );

  // Render immediately so public pages never stall on auth verification
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
