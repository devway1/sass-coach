'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, mapApiUser, roleHome, tokenStore } from '@/lib/api';
import { useAuthStore } from '@/store';

/**
 * Hydrates the existing Zustand auth store from the backend on mount:
 * if an access token exists, fetch /auth/me; on failure, clear the session.
 * Renders nothing — purely a session bootstrap.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setTokens = useAuthStore((s) => s.setTokens);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = tokenStore.access;
      if (!token) {
        if (!cancelled) setLoading(false);
        return;
      }
      setTokens(token, tokenStore.refresh);
      try {
        const data = await api.get('/auth/me');
        if (cancelled) return;
        if (data?.user) setUser(mapApiUser(data.user));
      } catch {
        if (!cancelled) {
          tokenStore.clear();
          setUser(null);
          setTokens(null, null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}

/** Shared login helper: stores tokens, hydrates the store, returns the API user. */
export async function loginWithApi(email: string, password: string) {
  const data = await api.post('/auth/login', { email, password }, { auth: false });
  if (data.accessToken) {
    tokenStore.set(data.accessToken, data.refreshToken);
    useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
  }
  if (data.user) useAuthStore.getState().setUser(mapApiUser(data.user));
  return data;
}

/**
 * Shared logout helper: clears the local session and navigates FIRST so the
 * UI responds immediately, then revokes the refresh token server-side in the
 * background (a slow /auth/logout round-trip must never freeze the UI).
 */
export async function logoutFromApi(router?: ReturnType<typeof useRouter>) {
  const refresh = tokenStore.refresh;
  tokenStore.clear();
  useAuthStore.getState().logout();
  if (router) router.push('/auth/login');
  if (refresh) {
    try {
      await api.post('/auth/logout', { refreshToken: refresh });
    } catch { /* already signed out locally — nothing to do */ }
  }
}

export { roleHome };
