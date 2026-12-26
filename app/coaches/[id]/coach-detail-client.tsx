'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Briefcase,
  Dumbbell,
  Lock,
  Star,
  TrendingDown,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/dashboard/api-feedback';
import { LightboxImage } from '@/components/dashboard/image-lightbox';
import {
  CoachAvatar,
  coachRole,
  useCoachSubscribeHref,
  type PublicCoach,
} from '@/components/marketing/coach-card';
import { api, ApiError } from '@/lib/api';

interface SuccessStory {
  id: string;
  clientName: string;
  story: string;
  beforeWeight?: number | null;
  afterWeight?: number | null;
  beforePhoto?: string | null;
  afterPhoto?: string | null;
  durationWeeks?: number | null;
}

export function CoachDetailClient({ coachId }: { coachId: string }) {
  const [coach, setCoach] = useState<PublicCoach | null>(null);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const subscribeHref = useCoachSubscribeHref(coachId);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadError(false);
      setNotFound(false);
      try {
        const [data, storyData] = await Promise.all([
          api.get<PublicCoach>(`/coaches/${coachId}/public`, { auth: false }),
          api.get<SuccessStory[]>(`/coaches/${coachId}/stories`, { auth: false }).catch(() => []),
        ]);
        if (cancelled) return;
        setCoach(data);
        setStories(Array.isArray(storyData) ? storyData : []);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setLoadError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [coachId, reloadKey]);

  const profile = coach?.coachProfile ?? {};
  const specs = Array.isArray(profile.specializations) ? profile.specializations : [];
  const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
  const rating = typeof profile.rating === 'number' && profile.rating > 0 ? profile.rating : null;
  const accepting = profile.isAcceptingClients !== false;
  const loading = coach === null && !notFound && !loadError;

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        {/* Hero band */}
        <section className="gradient-hero pt-36 pb-14">
          <div className="container-custom">
            <Link
              href="/coaches"
              className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-gray-300 transition-colors hover:text-orange-400"
            >
              <ArrowRight className="h-4 w-4" />
              كل المدربين
            </Link>

            {loading && (
              <div role="status" aria-label="جاري تحميل ملف المدرب" aria-hidden="true">
                <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                  <Skeleton className="h-28 w-28 rounded-3xl bg-white/10" />
                  <div className="space-y-3">
                    <Skeleton className="h-8 w-52 bg-white/10" />
                    <Skeleton className="h-5 w-36 bg-white/10" />
                    <div className="flex gap-2">
                      <Skeleton className="h-7 w-28 rounded-full bg-white/10" />
                      <Skeleton className="h-7 w-24 rounded-full bg-white/10" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {coach && (
              <div className="flex animate-fade-in flex-col items-start gap-6 sm:flex-row sm:items-center">
                <CoachAvatar
                  coach={coach}
                  className="h-28 w-28 shrink-0 rounded-3xl ring-4 ring-white/10"
                  textClassName="text-4xl"
                />
                <div className="min-w-0">
                  <h1 className="text-3xl font-black leading-snug text-white md:text-4xl">{coach.fullName}</h1>
                  <p className="mt-1.5 flex items-center gap-1.5 font-semibold text-orange-400">
                    <BadgeCheck className="h-5 w-5 shrink-0" />
                    {coachRole(coach)}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {profile.experienceYears != null && profile.experienceYears > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] font-semibold text-gray-200">
                        <Briefcase className="h-3.5 w-3.5 text-orange-400" />
                        خبرة {profile.experienceYears} سنوات
                      </span>
                    )}
                    {rating != null && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] font-semibold text-gray-200">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        تقييم {rating.toLocaleString('ar-EG-u-nu-latn', { maximumFractionDigits: 1 })}
                      </span>
                    )}
                    {coach.traineesCount != null && coach.traineesCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] font-semibold text-gray-200">
                        <Users className="h-3.5 w-3.5 text-orange-400" />
                        درّب {coach.traineesCount} متدرب
                      </span>
                    )}
                    {accepting ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-[13px] font-bold text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        يستقبل عملاء جدد
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] font-bold text-gray-300">
                        مكتمل العدد حاليًا
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="container-custom py-12">
          {notFound && (
            <ErrorState
              title="المدرب غير موجود"
              description="ربما تمت إزالة هذا المدرب من المنصة أو أن الرابط غير صحيح."
            />
          )}
          {loadError && (
            <ErrorState
              title="تعذّر تحميل ملف المدرب"
              description="حدثت مشكلة أثناء الاتصال بالخادم. تأكد من اتصالك وحاول مرة أخرى."
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          )}
          {(notFound || loadError) && (
            <div className="mt-6 text-center">
              <Button asChild variant="outline" className="rounded-xl font-bold">
                <Link href="/coaches">تصفح كل المدربين</Link>
              </Button>
            </div>
          )}

          {loading && (
            <div className="grid gap-8 lg:grid-cols-3" aria-hidden="true">
              <div className="space-y-6 lg:col-span-2">
                <div className="rounded-3xl border border-border bg-card p-6">
                  <Skeleton className="mb-4 h-6 w-32" />
                  <div className="space-y-2.5">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                </div>
                <div className="rounded-3xl border border-border bg-card p-6">
                  <Skeleton className="mb-4 h-6 w-40" />
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-28 rounded-full" />
                    <Skeleton className="h-8 w-24 rounded-full" />
                    <Skeleton className="h-8 w-32 rounded-full" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-64 rounded-3xl" />
            </div>
          )}

          {coach && (
            <div className="grid items-start gap-8 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                {profile.bio && (
                  <section className="animate-fade-in rounded-3xl border border-border bg-card p-6 md:p-8">
                    <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-foreground">
                      <Dumbbell className="h-5 w-5 text-orange-500" />
                      نبذة عن المدرب
                    </h2>
                    <p className="leading-loose text-muted-foreground">{profile.bio}</p>
                  </section>
                )}

                {specs.length > 0 && (
                  <section className="animate-fade-in rounded-3xl border border-border bg-card p-6 md:p-8">
                    <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-foreground">
                      <BadgeCheck className="h-5 w-5 text-orange-500" />
                      التخصصات
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {specs.map((spec) => (
                        <Badge
                          key={spec}
                          variant="secondary"
                          className="rounded-full px-4 py-2 text-sm font-bold"
                        >
                          {spec}
                        </Badge>
                      ))}
                    </div>
                  </section>
                )}

                {certs.length > 0 && (
                  <section className="animate-fade-in rounded-3xl border border-border bg-card p-6 md:p-8">
                    <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-foreground">
                      <Award className="h-5 w-5 text-orange-500" />
                      الشهادات والاعتمادات
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {certs.map((cert) => (
                        <span
                          key={cert}
                          className="inline-flex items-center gap-2 rounded-xl border border-orange-500/25 bg-orange-500/5 px-4 py-2.5 text-sm font-bold text-foreground"
                        >
                          <Award className="h-4 w-4 text-orange-500" />
                          {cert}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                <section className="animate-fade-in rounded-3xl border border-border bg-card p-6 md:p-8">
                  <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-foreground">
                    <TrendingDown className="h-5 w-5 text-orange-500" />
                    قصص نجاح متدربيه
                  </h2>
                  {stories.length === 0 ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      لا توجد قصص نجاح منشورة لهذا المدرب بعد — ستظهر هنا نتائج متدربيه فور نشرها.
                    </p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {stories.map((s) => (
                        <article key={s.id} className="space-y-3 rounded-2xl border border-border p-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-foreground">{s.clientName}</p>
                            {s.beforeWeight != null && s.afterWeight != null && (
                              <Badge variant="secondary" className="shrink-0 text-xs">
                                {s.beforeWeight} ← {s.afterWeight} كجم
                              </Badge>
                            )}
                          </div>
                          {(s.beforePhoto || s.afterPhoto) && (
                            <div className="grid grid-cols-2 gap-2">
                              {s.beforePhoto && (
                                <LightboxImage
                                  src={s.beforePhoto}
                                  alt="قبل"
                                  className="aspect-square w-full rounded-lg object-cover"
                                />
                              )}
                              {s.afterPhoto && (
                                <LightboxImage
                                  src={s.afterPhoto}
                                  alt="بعد"
                                  className="aspect-square w-full rounded-lg object-cover"
                                />
                              )}
                            </div>
                          )}
                          <p className="text-sm leading-relaxed text-muted-foreground">{s.story}</p>
                          {s.durationWeeks != null && s.durationWeeks > 0 && (
                            <p className="text-xs text-muted-foreground">خلال {s.durationWeeks} أسبوع</p>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Sticky subscribe card */}
              <aside className="animate-fade-in rounded-3xl border border-border bg-card p-6 lg:sticky lg:top-28">
                <h2 className="text-lg font-black text-foreground">ابدأ مع {coach.fullName}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  خطة تدريب ونظام غذائي مصممان لحالتك وهدفك، مع متابعة وتواصل مباشر عبر المنصة.
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-orange-500" />
                    برنامج مخصص بالكامل لهدفك
                  </li>
                  <li className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-orange-500" />
                    متابعة أسبوعية وتعديلات مستمرة
                  </li>
                  <li className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-orange-500" />
                    تواصل مباشر مع المدرب عبر الرسائل
                  </li>
                </ul>
                {accepting ? (
                  <Button
                    asChild
                    className="mt-6 h-12 w-full rounded-xl bg-orange-600 font-bold text-white shadow-lg shadow-orange-600/20 hover:bg-orange-700"
                  >
                    <Link href={subscribeHref}>اشترك مع المدرب</Link>
                  </Button>
                ) : (
                  <Button disabled className="mt-6 h-12 w-full rounded-xl font-bold">
                    مكتمل العدد حاليًا
                  </Button>
                )}
                <Button asChild variant="outline" className="mt-2.5 h-11 w-full rounded-xl font-bold">
                  <Link href="/pricing">اطّلع على الباقات والأسعار</Link>
                </Button>
                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  التواصل مع المدرب يتاح بعد تأكيد الدفع وتفعيل اشتراكك.
                </p>
              </aside>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
