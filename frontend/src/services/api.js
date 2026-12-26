import axios from 'axios';

const TOKEN_KEY = 'aarohi_auth_token';

export const getStoredToken = () => {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(TOKEN_KEY) ||
      window.sessionStorage.getItem(TOKEN_KEY) ||
      null
    );
  } catch {
    return null;
  }
};

export const setStoredToken = (token, rememberMe = true) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    if (!token) return;
    if (rememberMe) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.sessionStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage access errors
  }
};

export const clearStoredToken = () => setStoredToken(null);

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEntry = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEntry && getStoredToken()) {
      clearStoredToken();
      if (unauthorizedHandler) {
        unauthorizedHandler(
          error.response?.data?.message || 'Your session has expired. Please sign in again.'
        );
      }
    }
    return Promise.reject(error);
  }
);

export const checkHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export default api;
