import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../services/api.js';
import {
  fetchCurrentUser,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  updateCustomerProfile,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));
  const [sessionMessage, setSessionMessage] = useState('');

  const handleForcedLogout = useCallback((message) => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    if (message) setSessionMessage(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleForcedLogout);
    return () => setUnauthorizedHandler(null);
  }, [handleForcedLogout]);

  // Restore session from stored JWT on page load
  useEffect(() => {
    const existing = getStoredToken();
    if (!existing) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    fetchCurrentUser()
      .then((res) => {
        if (!cancelled && res?.user) {
          setUser(res.user);
          setToken(existing);
        }
      })
      .catch(() => {
        if (!cancelled) {
          handleForcedLogout('Your session has expired. Please sign in again.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [handleForcedLogout]);

  const register = async (payload) => {
    const res = await registerCustomer(payload);
    if (res?.token && res?.user) {
      setStoredToken(res.token, true);
      setToken(res.token);
      setUser(res.user);
      setSessionMessage('');
    }
    return res;
  };

  const login = async (payload) => {
    const res = await loginCustomer(payload);
    if (res?.token && res?.user) {
      setStoredToken(res.token, Boolean(payload.rememberMe));
      setToken(res.token);
      setUser(res.user);
      setSessionMessage('');
    }
    return res;
  };

  const logout = async () => {
    try {
      await logoutCustomer();
    } catch {
      // Clear local session regardless of network state
    } finally {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setSessionMessage('');
    }
  };

  const updateProfile = async (payload) => {
    const res = await updateCustomerProfile(payload);
    if (res?.user) {
      setUser(res.user);
    }
    return res;
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    sessionMessage,
    clearSessionMessage: () => setSessionMessage(''),
    register,
    login,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
