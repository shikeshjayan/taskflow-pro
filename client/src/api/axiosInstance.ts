import axios, { type AxiosError, type AxiosInstance } from 'axios';
import { useAuthStore } from '@/store/authStore';

// Axios instance with base URL from env + credentials (httpOnly refreshToken cookie).
const axiosInstance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Endpoints that must not trigger the refresh flow on 401.
const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh'];

// In-flight refresh promise so concurrent 401s share a single refresh call.
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

// Request interceptor: attach Bearer access token from zustand auth store.
axiosInstance.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: 401 → single refresh flow → retry original request.
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const { config } = error;
    const isAuthEndpoint = AUTH_ENDPOINTS.some((ep) =>
      config?.url?.includes(ep)
    );

    if (!config || error.response?.status !== 401 || isAuthEndpoint) {
      return Promise.reject(error);
    }

    // Only one refresh call at a time for concurrent 401s.
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = axiosInstance
        .post<{ data: { accessToken: string } }>('/auth/refresh')
        .then((res) => {
          const token = res.data.data.accessToken;
          useAuthStore.getState().setAccessToken(token);
          return token;
        })
        .catch(() => {
          // Refresh failed — clear auth and redirect to login.
          useAuthStore.getState().logout();
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
          return null;
        })
        .finally(() => {
          isRefreshing = false;
        });
    }

    try {
      const token = await refreshPromise;
      if (!token) {
        return Promise.reject(error);
      }
      config.headers.Authorization = `Bearer ${token}`;
      return axiosInstance(config);
    } catch {
      return Promise.reject(error);
    }
  }
);

export default axiosInstance;
