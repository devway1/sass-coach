'use client';

/**
 * Coach: the shared exercise library — the owner's exact page (same
 * component), visible only while the owner grants this coach
 * «تطوير المكتبة» (CoachProfile.canDevelopLibrary). Without the grant the
 * nav item never appears, and a direct visit shows the lock note below.
 */
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { ExerciseLibraryManager } from '@/components/dashboard/exercise-library-manager';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { Lock } from 'lucide-react';

export default function CoachExerciseLibraryPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await api.get<any>('/auth/me');
        if (!cancelled) setAllowed(!!me?.profile?.canDevelopLibrary);
      } catch {
        if (!cancelled) setAllowed(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <CoachLayout>
      {allowed === null ? (
        <LoadingNote />
      ) : allowed ? (
        <ExerciseLibraryManager />
      ) : (
        <div className="bg-card border border-dashed border-border rounded-2xl p-10 text-center space-y-2">
          <Lock className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="font-bold text-foreground">صفحة مكتبة التمارين غير مفعّلة لحسابك</p>
          <p className="text-sm text-muted-foreground">
            تظهر هذه الصفحة — بنفس صلاحيات مالك المنصة — عندما يمنحك المالك صلاحية «تطوير المكتبة» من صفحة المدربين.
          </p>
        </div>
      )}
    </CoachLayout>
  );
}
