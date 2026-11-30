'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError, mapApiUser, roleHome, tokenStore } from '@/lib/api';
import { useAuthStore } from '@/store';

/**
 * Hydrates the existing Zustand auth store from the backend on mount:
 * if an access token exists, fetch /auth/me; on failure, clear the session.
 * EXCEPTION: when the API is unreachable (network error, status 0) the
 * stored token is kept and `authUnreachable` is set, so dashboards can show
 * an honest "server unreachable" screen with a retry instead of silently
 * bouncing a signed-in user to the login page as if they were logged out.
 * Renders nothing — purely a session bootstrap.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setTokens = useAuthStore((s) => s.setTokens);
  const setAuthUnreachable = useAuthStore((s) => s.setAuthUnreachable);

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
        setAuthUnreachable(false);
        if (data?.user) setUser(mapApiUser(data.user));
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 0) {
            // Server unreachable — keep the token so the user can retry
            // once it is back, and let the guard show an honest error.
            setAuthUnreachable(true);
          } else {
            tokenStore.clear();
            setUser(null);
            setTokens(null, null);
            setAuthUnreachable(false);
          }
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
