import { useState, useEffect } from 'react';
import { getProfile, logout as authLogout } from '../services/authService';

/**
 * Custom hook for managing authentication state
 */
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (token) {
          const profile = await getProfile();
          setUser(profile);
        } else {
          setUser(null);
        }
      } catch (err) {
        setError(err.message);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    initAuth();
  }, []);
  
  const login = async (email, password, mfaCode = null) => {
    try {
      // This would be implemented in the auth service
      throw new Error('Not implemented');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };
  
  const logout = () => {
    authLogout();
    setUser(null);
    setError(null);
  };
  
  return {
    user,
    loading,
    error,
    login,
    logout,
  };
};