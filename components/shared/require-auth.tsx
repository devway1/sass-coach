'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store';
import { roleHome } from '@/lib/api';

/**
 * Dashboard route guard — every dashboard layout uses this.
 * While the session is hydrating (AuthProvider fetching /auth/me) nothing
 * is decided yet. Once hydration finishes, a visitor without a session is
 * sent to /auth/login, and a signed-in user with the wrong role is sent to
 * their own dashboard. When the API is unreachable, no redirect happens —
 * `unreachable` is true and layouts show an honest server-error screen
 * with a retry instead. Returns `ready` — layouts render a neutral loading
 * screen until it is true, so a logged-out visitor never sees the dashboard
 * shell or a "failed to load from server" error card.
 */
export function useRequireRole(allowedApiRoles: string[]) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const unreachable = useAuthStore((s) => s.authUnreachable);

  useEffect(() => {
    if (isLoading || unreachable) return;
    if (!user) {
      router.replace('/auth/login');
      return;
    }
    const apiRole =
      (user as any).apiRole ||
      ({ client: 'TRAINEE', coach: 'COACH', admin: 'ADMIN' } as Record<string, string>)[user.role] ||
      '';
    if (apiRole && !allowedApiRoles.includes(apiRole)) {
      router.replace(roleHome(apiRole));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, user, unreachable, router]);

  const apiRole =
    (user as any)?.apiRole ||
    ({ client: 'TRAINEE', coach: 'COACH', admin: 'ADMIN' } as Record<string, string>)[user?.role || ''] ||
    '';
  const ready = !isLoading && !unreachable && !!user && allowedApiRoles.includes(apiRole);
  return { ready, isLoading, unreachable };
}
