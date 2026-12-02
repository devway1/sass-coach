'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store';
import { Wrench } from 'lucide-react';

/**
 * «وضع الصيانة» (admin settings → عام): when the owner turns it on, public
 * pages show a maintenance screen. Dashboards and auth pages are excluded
 * (the API itself 503s non-admins there), and signed-in admins bypass the
 * screen so the owner can keep working.
 */
const EXCLUDED_PREFIXES = ['/admin', '/coach', '/dashboard', '/auth', '/login', '/register'];

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const [maintenance, setMaintenance] = useState(false);

  const excluded = EXCLUDED_PREFIXES.some((p) => pathname?.startsWith(p));
  const isAdmin = (user as any)?.role === 'admin' || (user as any)?.apiRole === 'ADMIN' || (user as any)?.apiRole === 'SUPER_ADMIN';

  useEffect(() => {
    if (excluded) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/settings/public', { auth: false });
        if (!cancelled) setMaintenance(data?.maintenanceMode === true || data?.maintenanceMode === 'true');
      } catch { /* unreachable API → don't block the site on a guess */ }
    })();
    return () => { cancelled = true; };
  }, [excluded, pathname]);

  if (!excluded && maintenance && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center max-w-md space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-500/[0.15] flex items-center justify-center">
            <Wrench className="w-8 h-8 text-orange-500" />
          </div>
          <h1 className="text-2xl font-black text-foreground">المنصة في وضع الصيانة</h1>
          <p className="text-muted-foreground leading-relaxed">
            نعمل حالياً على تحسين المنصة ونعتذر عن الإزعاج — سنعود إليكم قريباً جداً.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
