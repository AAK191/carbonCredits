import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const SESSION_EXPIRED_EVENT = 'cb:session-expired';

const CSRF_COOKIE_NAME = 'cb_csrf';
const CSRF_STORAGE_KEY = 'cb_csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';

function getCookie(name: string): string | null {
  const escaped = name.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
});

// Attach CSRF token on state-changing requests
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? 'get').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = getCookie(CSRF_COOKIE_NAME) || sessionStorage.getItem(CSRF_STORAGE_KEY);
    if (csrfToken) {
      config.headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }
  return config;
});

// Capture csrfToken from auth responses & broadcast 401 expiry for non-auth routes
api.interceptors.response.use(
  (response) => {
    const csrfToken = response.data?.data?.csrfToken;
    if (typeof csrfToken === 'string' && csrfToken) {
      sessionStorage.setItem(CSRF_STORAGE_KEY, csrfToken);
    }
    return response;
  },
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    const isAuthCheck = url.includes('/auth/login') || url.includes('/auth/me');

    if (error.response?.status === 401 && !isAuthCheck) {
      sessionStorage.removeItem(CSRF_STORAGE_KEY);
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string; errors?: Array<{ message?: string }> }
      | undefined;

    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (Array.isArray(data?.errors) && data?.errors[0]?.message) {
      return data.errors[0].message;
    }
    if (error.message) return error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === 'string' && error.trim()) {
    return error;
  }

  return fallback;
}

export default api;