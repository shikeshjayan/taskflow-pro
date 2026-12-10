import { create } from 'zustand';
import type { User } from '@/types/index';
import { authApi } from '@/api/authApi';

type AuthState = {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
};

type AuthActions = {
  setAuth: (user: User, accessToken: string) => void;
  setAccessToken: (token: string) => void;
  logout: () => void;
  initAuth: () => Promise<void>;
};

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true,

  setAuth: (user, accessToken) => {
    set({ user, accessToken, isAuthenticated: true });
  },

  setAccessToken: (token) => {
    set({ accessToken: token, isAuthenticated: true });
  },

  logout: () => {
    set({ user: null, accessToken: null, isAuthenticated: false, isInitializing: false });
  },

  initAuth: async () => {
    try {
      // Try to refresh access token using the httpOnly refreshToken cookie.
      const { accessToken } = await authApi.refresh();
      useAuthStore.getState().setAccessToken(accessToken);

      // Fetch current user profile.
      const { user } = await authApi.getMe();
      useAuthStore.getState().setAuth(user, accessToken);
    } catch {
      // No valid refresh token or session expired — remain unauthenticated.
      set({ user: null, accessToken: null, isAuthenticated: false, isInitializing: false });
    }
  },
}));
