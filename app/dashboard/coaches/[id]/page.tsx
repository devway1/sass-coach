'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { ErrorState } from '@/components/dashboard/api-feedback';
import { FormSkeleton } from '@/components/dashboard/skeletons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Award, Briefcase, ChevronRight, Lock, Star, TrendingDown, Users } from 'lucide-react';

/**
 * Coach details page (spec item 15): bio, specialties, certifications,
 * experience, and the PUBLISHED success stories of trainees he trained.
 * Reachable before payment from the coach-choice cards; deliberately has
 * NO working contact action — chat unlocks after payment confirmation.
 */
export default function CoachDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const coachId = String(params?.id || '');
  const [coach, setCoach] = useState<any>(null);
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [c, s] = await Promise.all([
          api.get<any>(`/coaches/${coachId}/public`, { auth: false }),
          api.get<any[]>(`/coaches/${coachId}/stories`, { auth: false }).catch(() => []),
        ]);
        setCoach(c);
        setStories(Array.isArray(s) ? s : []);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [coachId]);

  const profile = coach?.coachProfile || {};
  const specs: string[] = Array.isArray(profile.specializations) ? profile.specializations : [];
  const certs: string[] = Array.isArray(profile.certifications) ? profile.certifications : [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <button onClick={() => router.push('/dashboard/subscription')} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
          <ChevronRight className="w-4 h-4" />
          رجوع لاختيار الخطة والمدرب
        </button>

        {loading && <FormSkeleton fields={4} />}
        {error && !loading && <ErrorState title="تعذّر تحميل بيانات المدرب" onRetry={() => window.location.reload()} />}

        {!loading && !error && coach && (
          <>
            <div className="bg-card border border-border rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-orange-500/[0.15] flex items-center justify-center shrink-0">
                {coach.avatarUrl ? (
                  <img src={coach.avatarUrl} alt={coach.fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-black text-orange-500">{(coach.fullName || '؟').charAt(0)}</span>
                )}
              </div>
              <div className="text-center sm:text-right flex-1">
                <h1 className="text-2xl font-black text-foreground">{coach.fullName}</h1>
                <div className="flex flex-wrap items-center gap-2 mt-2 justify-center sm:justify-start">
                  <Badge variant="secondary" className="gap-1"><Briefcase className="w-3.5 h-3.5" /> خبرة {profile.experienceYears || 0} سنوات</Badge>
                  <Badge variant="secondary" className="gap-1"><Users className="w-3.5 h-3.5" /> درّب {coach.traineesCount || 0} متدرب</Badge>
                  {profile.rating > 0 && <Badge variant="secondary" className="gap-1"><Star className="w-3.5 h-3.5" /> {profile.rating}</Badge>}
                  {profile.isAcceptingClients === false && <Badge className="bg-red-500/10 text-red-500 border-red-500/30">لا يستقبل عملاء جدد حالياً</Badge>}
                </div>
                {profile.bio && <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{profile.bio}</p>}
              </div>
            </div>

            {(specs.length > 0 || certs.length > 0) && (
              <div className="grid sm:grid-cols-2 gap-4">
                {specs.length > 0 && (
                  <div className="bg-card border border-border rounded-2xl p-6">
                    <h2 className="font-bold text-foreground mb-3">التخصصات</h2>
                    <div className="flex flex-wrap gap-2">
                      {specs.map((s) => <Badge key={s} className="bg-orange-500/10 text-orange-500 border-orange-500/20">{s}</Badge>)}
                    </div>
                  </div>
                )}
                {certs.length > 0 && (
                  <div className="bg-card border border-border rounded-2xl p-6">
                    <h2 className="font-bold text-foreground mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-orange-500" /> الشهادات</h2>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {certs.map((c) => <li key={c}>• {c}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-orange-500" />
                قصص نجاح متدربينه
              </h2>
              {stories.length === 0 ? (
                <p className="text-sm text-muted-foreground">لا توجد قصص نجاح منشورة لهذا المدرب بعد.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {stories.map((s) => (
                    <div key={s.id} className="rounded-xl border border-border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-foreground">{s.clientName}</p>
                        {s.beforeWeight != null && s.afterWeight != null && (
                          <Badge variant="secondary" className="text-xs">{s.beforeWeight} ← {s.afterWeight} كجم</Badge>
                        )}
                      </div>
                      {(s.beforePhoto || s.afterPhoto) && (
                        <div className="grid grid-cols-2 gap-2">
                          {s.beforePhoto && <LightboxImage src={s.beforePhoto} alt="قبل" className="rounded-lg aspect-square object-cover w-full" />}
                          {s.afterPhoto && <LightboxImage src={s.afterPhoto} alt="بعد" className="rounded-lg aspect-square object-cover w-full" />}
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground leading-relaxed">{s.story}</p>
                      {s.durationWeeks && <p className="text-xs text-muted-foreground">خلال {s.durationWeeks} أسبوع</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-secondary/30 px-5 py-4 flex flex-col sm:flex-row items-center gap-3">
              <p className="text-sm text-muted-foreground flex items-center gap-2 flex-1">
                <Lock className="w-4 h-4 shrink-0" />
                التواصل مع المدرب يتاح بعد تأكيد الدفع وتفعيل اشتراكك.
              </p>
              <Button
                className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shrink-0"
                onClick={() => router.push(`/dashboard/subscription?coach=${coachId}`)}
              >
                اختيار هذا المدرب والمتابعة للاشتراك
              </Button>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
