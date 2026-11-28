'use client';

/**
 * Typed API client for the SASS-Coach backend.
 * - Base URL: NEXT_PUBLIC_API_URL (default http://localhost:4000/api)
 * - Attaches the access token from localStorage.
 * - On 401, tries ONE refresh (rotating refresh token via cookie / stored token),
 *   then retries the original request once.
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const ACCESS_KEY = 'sass_access_token';
const REFRESH_KEY = 'sass_refresh_token';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const tokenStore = {
  get access(): string | null {
    try { return localStorage.getItem(ACCESS_KEY); } catch { return null; }
  },
  get refresh(): string | null {
    try { return localStorage.getItem(REFRESH_KEY); } catch { return null; }
  },
  set(access: string, refresh?: string) {
    try {
      localStorage.setItem(ACCESS_KEY, access);
      if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    } catch { /* ignore */ }
  },
  clear() {
    try {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    } catch { /* ignore */ }
  },
};

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: tokenStore.refresh || undefined }),
        });
        if (!res.ok) return false;
        const json = await res.json();
        const data = json.data || json;
        if (data.accessToken) {
          tokenStore.set(data.accessToken, data.refreshToken);
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiRequest<T = any>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;

  const doFetch = () =>
    fetch(`${API_URL}${path}`, {
      ...rest,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(auth && tokenStore.access ? { Authorization: `Bearer ${tokenStore.access}` } : {}),
        ...(headers || {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res = await doFetch();

  if (res.status === 401 && auth) {
    const refreshed = await tryRefresh();
    if (refreshed) res = await doFetch();
  }

  let json: any = null;
  try { json = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    throw new ApiError(res.status, json?.error || 'حدث خطأ في الاتصال بالخادم', json?.code);
  }
  return (json?.data !== undefined ? json.data : json) as T;
}

export const api = {
  get: <T = any>(path: string, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T = any>(path: string, body?: unknown, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'POST', body }),
  patch: <T = any>(path: string, body?: unknown, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  put: <T = any>(path: string, body?: unknown, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'PUT', body }),
  delete: <T = any>(path: string, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'DELETE' }),
};

/** Map a backend user to the frontend store shape (keeps existing components working). */
export function mapApiUser(u: any) {
  const roleMap: Record<string, 'client' | 'coach' | 'admin'> = {
    TRAINEE: 'client',
    COACH: 'coach',
    ADMIN: 'admin',
    SUPER_ADMIN: 'admin',
  };
  return {
    id: u.id,
    email: u.email,
    full_name: u.fullName ?? u.full_name ?? '',
    phone: u.phone,
    avatar_url: u.avatarUrl ?? u.avatar_url,
    role: roleMap[u.role] || 'client',
    apiRole: u.role,
    created_at: u.createdAt ?? u.created_at ?? new Date().toISOString(),
    updated_at: u.updatedAt ?? u.updated_at ?? new Date().toISOString(),
  } as any;
}

export function roleHome(role?: string): string {
  switch (role) {
    case 'COACH': return '/coach/dashboard';
    case 'ADMIN':
    case 'SUPER_ADMIN': return '/admin/dashboard';
    default: return '/dashboard';
  }
}
