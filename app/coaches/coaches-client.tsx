'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Dumbbell, Users } from 'lucide-react';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/dashboard/api-feedback';
import { CoachCard, type PublicCoach } from '@/components/marketing/coach-card';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const ALL = 'الكل';

function CoachCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card" aria-hidden="true">
      <Skeleton className="h-20 w-full rounded-none" />
      <div className="px-6 pb-6">
        <Skeleton className="-mt-10 mb-3 h-20 w-20 rounded-2xl ring-4 ring-card" />
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-2 h-4 w-28" />
        <Skeleton className="mt-4 h-3.5 w-44" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
        <div className="mt-4 flex gap-1.5">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="mt-6 flex gap-2">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="h-11 w-28 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function CoachesClient() {
  const [coaches, setCoaches] = useState<PublicCoach[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeSpec, setActiveSpec] = useState(ALL);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadError(false);
      try {
        const data = await api.get<PublicCoach[]>('/coaches', { auth: false });
        if (!cancelled) setCoaches(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setLoadError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Filter chips come from the real specializations on the platform — the
  // variety (muscle building, fat loss, women's fitness, strength…) makes
  // filtering genuinely useful even with a small roster.
  const specializations = useMemo(() => {
    const counts = new Map<string, number>();
    for (const coach of coaches ?? []) {
      for (const spec of coach.coachProfile?.specializations ?? []) {
        counts.set(spec, (counts.get(spec) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([spec]) => spec);
  }, [coaches]);

  const visible = useMemo(() => {
    if (!coaches) return [];
    if (activeSpec === ALL) return coaches;
    return coaches.filter((c) => (c.coachProfile?.specializations ?? []).includes(activeSpec));
  }, [coaches, activeSpec]);

  const loading = coaches === null && !loadError;

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        <section className="gradient-hero pt-36 pb-16">
          <div className="container-custom">
            <Badge className="mb-4 border-orange-500/30 bg-orange-500/20 text-orange-400">المدربين</Badge>
            <h1 className="mb-3 text-3xl font-black text-white md:text-4xl">تعرّف على مدربين المنصة</h1>
            <p className="max-w-xl leading-relaxed text-gray-300">
              مدربون معتمدون بخبرات وتخصصات مختلفة — اختر من يناسب هدفك، وابدأ معه خطة تدريب وتغذية
              مصممة لك ومتابعة أسبوعية حتى تصل لنتيجتك.
            </p>
            {coaches !== null && coaches.length > 0 && (
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-gray-200">
                <Users className="h-4 w-4 text-orange-400" />
                {coaches.length} مدرب معتمد على المنصة
              </p>
            )}
          </div>
        </section>

        <div className="container-custom py-12">
          {loading && (
            <div
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              role="status"
              aria-label="جاري تحميل المدربين"
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <CoachCardSkeleton key={i} />
              ))}
            </div>
          )}

          {!loading && loadError && (
            <ErrorState
              title="تعذّر تحميل المدربين"
              description="حدثت مشكلة أثناء الاتصال بالخادم. تأكد من اتصالك وحاول مرة أخرى."
              onRetry={() => {
                setCoaches(null);
                setReloadKey((k) => k + 1);
              }}
            />
          )}

          {!loading && !loadError && coaches !== null && coaches.length === 0 && (
            <EmptyState
              icon={Dumbbell}
              title="لا يوجد مدربون متاحون حاليًا"
              description="سيظهر المدربون هنا فور إضافتهم إلى المنصة. يمكنك في الوقت نفسه الاطلاع على الباقات واختيار ما يناسبك."
              action={
                <Button asChild className="rounded-xl bg-orange-600 font-bold text-white hover:bg-orange-700">
                  <Link href="/pricing">اطّلع على الباقات</Link>
                </Button>
              }
            />
          )}

          {!loading && !loadError && coaches !== null && coaches.length > 0 && (
            <>
              {specializations.length > 1 && (
                <div
                  className="mb-8 flex items-center gap-2 overflow-x-auto pb-2"
                  role="group"
                  aria-label="تصفية المدربين حسب التخصص"
                >
                  {[ALL, ...specializations].map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => setActiveSpec(spec)}
                      aria-pressed={activeSpec === spec}
                      className={cn(
                        'shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition-all duration-200',
                        activeSpec === spec
                          ? 'border-orange-600 bg-orange-600 text-white shadow-lg shadow-orange-600/20'
                          : 'border-border bg-card text-muted-foreground hover:border-orange-500/40 hover:text-foreground',
                      )}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              )}

              {visible.length === 0 ? (
                <EmptyState
                  icon={Dumbbell}
                  title="لا يوجد مدربون في هذا التخصص بعد"
                  description="جرّب تخصصًا آخر أو اعرض كل المدربين."
                  action={
                    <Button
                      variant="outline"
                      className="rounded-xl font-bold"
                      onClick={() => setActiveSpec(ALL)}
                    >
                      عرض كل المدربين
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {visible.map((coach, i) => (
                    <CoachCard key={coach.id} coach={coach} index={i} />
                  ))}
                </div>
              )}

              {/* Closing CTA */}
              <section className="gradient-hero mt-16 rounded-3xl px-6 py-10 text-center md:px-12">
                <h2 className="text-2xl font-black text-white md:text-3xl">مش عارف تختار مين؟</h2>
                <p className="mx-auto mt-3 max-w-lg leading-relaxed text-gray-300">
                  ابدأ بالباقة المناسبة لهدفك، واختر مدربك أثناء الاشتراك — ولو احتجت مساعدة في الاختيار،
                  فريقنا هيوجهك للمدرب الأنسب لحالتك.
                </p>
                <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button
                    asChild
                    className="h-12 rounded-xl bg-orange-600 px-7 font-bold text-white shadow-lg shadow-orange-600/25 hover:bg-orange-700"
                  >
                    <Link href="/pricing">
                      اطّلع على الباقات
                      <ArrowLeft className="ms-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 rounded-xl border-white/25 bg-transparent px-7 font-bold text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href="/contact">تواصل معنا</Link>
                  </Button>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
