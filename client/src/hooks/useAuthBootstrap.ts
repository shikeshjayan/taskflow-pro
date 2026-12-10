import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

/**
 * Bootstrap auth on app mount: refresh token + /me so page reloads stay logged in.
 */
export const useAuthBootstrap = () => {
  const { initAuth, isInitializing } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return { isInitializing };
};
