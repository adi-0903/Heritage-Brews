/**
 * Heritage Brews — Frontend API Utility
 * Centralized fetch logic with JWT handling, automatic token refresh, and 204 support.
 */

let BASE_URL = import.meta.env.VITE_API_URL;
if (!BASE_URL) {
  BASE_URL =
    import.meta.env.MODE === 'production'
      ? 'https://heritage-brews.onrender.com/api/'
      : 'http://127.0.0.1:8000/api/';
}

if (!BASE_URL.endsWith('/')) {
  BASE_URL += '/';
}

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (!res.ok) return null;

      const data = await res.json();
      if (data?.access) {
        localStorage.setItem('access_token', data.access);
        if (data.refresh) {
          localStorage.setItem('refresh_token', data.refresh);
        }
        return data.access;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseResponseBody(response) {
  if (response.status === 204 || response.status === 205) {
    return null;
  }
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

const PUBLIC_AUTH_ENDPOINTS = new Set([
  'auth/login/',
  'auth/register/',
  'auth/google/',
  'auth/token/refresh/',
]);

async function apiRequest(endpoint, options = {}, _retried = false) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const isPublicAuthEndpoint = PUBLIC_AUTH_ENDPOINTS.has(cleanEndpoint);
  const token = isPublicAuthEndpoint ? null : localStorage.getItem('access_token');
  const headers = { ...options.headers };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = { ...options, headers };

  if (config.body && !(config.body instanceof FormData) && typeof config.body !== 'string') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${BASE_URL}${cleanEndpoint}`, config);

  if (response.status === 401 && token && !_retried && !isPublicAuthEndpoint) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest(endpoint, options, true);
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    window.dispatchEvent(new Event('auth:expired'));
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    let errorMessage = data?.detail || data?.error || data?.message;
    if (!errorMessage && data && typeof data === 'object') {
      const firstVal = Object.values(data).flat().shift();
      if (typeof firstVal === 'string') errorMessage = firstVal;
    }
    const err = new Error(errorMessage || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (endpoint, options = {}) => apiRequest(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options = {}) => apiRequest(endpoint, { ...options, method: 'POST', body }),
  put: (endpoint, body, options = {}) => apiRequest(endpoint, { ...options, method: 'PUT', body }),
  patch: (endpoint, body, options = {}) => apiRequest(endpoint, { ...options, method: 'PATCH', body }),
  delete: (endpoint, options = {}) => apiRequest(endpoint, { ...options, method: 'DELETE' }),
};

export default api;
