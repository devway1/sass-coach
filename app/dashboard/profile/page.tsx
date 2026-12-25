'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { TraineeDataForm } from '@/components/dashboard/trainee-data-form';
import { StartingPhotos } from '@/components/dashboard/starting-photos';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { ErrorState } from '@/components/dashboard/api-feedback';
import { FormSkeleton } from '@/components/dashboard/skeletons';
import { CalendarDays, Mail, Phone, User } from 'lucide-react';

/**
 * The trainee's REAL profile page (spec item 8): personal data + full
 * nutrition/gym data + starting photos. «الملف الشخصي» in the account menu
 * lands here; «الإعدادات» goes to settings — they are different pages.
 */
export default function TraineeProfilePage() {
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setMe(await api.get<any>('/auth/me'));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const user = me?.user || {};
  const coach = me?.traineeProfile?.coach;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <User className="w-6 h-6 text-orange-500" />
            الملف الشخصي
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">بياناتك الشخصية وبيانات التغذية والجيم وصور البداية</p>
        </div>

        {loading && <FormSkeleton fields={4} />}
        {error && !loading && <ErrorState title="تعذّر تحميل ملفك الشخصي" onRetry={() => window.location.reload()} />}

        {!loading && !error && (
          <>
            {/* Identity card */}
            <div className="bg-card border border-border rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
              <AvatarUpload initialUrl={user.avatarUrl || undefined} fallback={(user.fullName || '؟').slice(0, 1)} />
              <div className="text-center sm:text-right space-y-1.5">
                <h2 className="text-xl font-black text-foreground">{user.fullName || '—'}</h2>
                <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start">
                  <Mail className="w-4 h-4" /> {user.email || '—'}
                </p>
                {user.phone && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start">
                    <Phone className="w-4 h-4" /> {user.phone}
                  </p>
                )}
                {user.createdAt && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start">
                    <CalendarDays className="w-4 h-4" />
                    عضو منذ {new Date(user.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long' })}
                  </p>
                )}
                {coach && <p className="text-sm text-orange-500 font-semibold">مدربك: {coach.fullName}</p>}
              </div>
            </div>

            {/* Nutrition & gym data */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">بيانات التغذية والجيم</h2>
              <TraineeDataForm />
            </div>

            {/* Starting photos */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-1">صور البداية</h2>
              <p className="text-xs text-muted-foreground mb-4">
                صورك من أربع زوايا — لو ما رفعتهاش وقت التسجيل ارفعها دلوقتي، وتقدر تستبدلها في أي وقت. مدربك بيشوفها في مراجعة متابعاتك.
              </p>
              <StartingPhotos />
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
