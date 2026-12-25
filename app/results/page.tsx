'use client';

import { useEffect, useMemo, useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/dashboard/api-feedback';
import { cn } from '@/lib/utils';
import { Search, Filter, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { resolvePhoto, type SuccessStory } from '@/components/marketing/transformations-section';

export default function ResultsPage() {
  const [stories, setStories] = useState<SuccessStory[] | null>(null);
  const [activeFilter, setActiveFilter] = useState('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStories(null);
    setFailed(false);
    (async () => {
      try {
        const data = await api.get<SuccessStory[]>('/stories', { auth: false });
        if (!cancelled) setStories(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) { setStories([]); setFailed(true); }
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const all = stories ?? [];

  // Filters are derived from the goals actually present in the data.
  const filters = useMemo(() => {
    const goals = Array.from(new Set(all.map((s) => s.goal).filter(Boolean))) as string[];
    return ['الكل', ...goals];
  }, [all]);

  const filtered = all.filter((s) => {
    if (activeFilter !== 'الكل' && s.goal !== activeFilter) return false;
    if (
      searchQuery &&
      !s.clientName.includes(searchQuery) &&
      !(s.goal || '').includes(searchQuery) &&
      !s.story.includes(searchQuery)
    )
      return false;
    return true;
  });

  // Hero stats are computed from the real stories themselves — nothing invented.
  const heroStats = useMemo(() => {
    const out: { value: string; label: string }[] = [];
    if (all.length === 0) return out;
    out.push({ value: String(all.length), label: 'قصة نجاح موثقة' });
    const durations = all.map((s) => s.durationWeeks).filter((d): d is number => d != null);
    if (durations.length > 0) {
      const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
      out.push({ value: `${avg} أسبوع`, label: 'متوسط مدة التحول' });
    }
    const losses = all
      .filter((s) => s.beforeWeight != null && s.afterWeight != null && s.afterWeight < s.beforeWeight!)
      .map((s) => s.beforeWeight! - s.afterWeight!);
    if (losses.length > 0) {
      const avgLoss = Math.round(losses.reduce((a, b) => a + b, 0) / losses.length);
      out.push({ value: `-${avgLoss} كجم`, label: 'متوسط خسارة الوزن' });
    }
    return out;
  }, [all]);

  const loading = stories === null;

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        {/* Hero */}
        <section className="gradient-hero pt-36 pb-16">
          <div className="container-custom text-center">
            <p className="text-orange-400 font-semibold text-sm uppercase tracking-widest mb-3">نتائج حقيقية</p>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
              تحولات مذهلة لعملاء حقيقيين
            </h1>
            <p className="text-gray-300 max-w-lg mx-auto">
              نتائج موثقة بالصور والأرقام لعملاء غيّروا أجسامهم وحياتهم مع برنامجنا
            </p>

            {/* Stats — computed from the published stories */}
            {heroStats.length > 0 && (
              <div className="grid grid-cols-3 gap-6 max-w-md mx-auto mt-10">
                {heroStats.map((stat, i) => (
                  <div key={i}>
                    <div className="text-2xl font-black text-orange-400">{stat.value}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="container-custom py-12">
          {loading && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="status" aria-label="جاري تحميل قصص النجاح" aria-hidden="true">
              {[0,1,2,3,4,5].map((i)=>(<div key={i} className="overflow-hidden rounded-2xl border border-border bg-card"><Skeleton className="h-56 w-full rounded-none" /><div className="space-y-3 p-5"><Skeleton className="h-5 w-36" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-2/3" /></div></div>))}
            </div>
          )}

          {!loading && failed && (
            <ErrorState title="تعذّر تحميل قصص النجاح" description="حدثت مشكلة أثناء الاتصال بالخادم." onRetry={() => setReloadKey((k) => k + 1)} />
          )}

          {!loading && !failed && all.length === 0 && (
            <EmptyState title="لا توجد قصص نجاح منشورة بعد" description="ستظهر قصص النجاح هنا فور نشرها." />
          )}

          {!loading && !failed && all.length > 0 && (
            <>
              {/* Search & Filter */}
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="ابحث باسم العميل أو الهدف..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-11 pr-10 pl-4 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
                  {filters.map((f) => (
                    <button
                      key={f}
                      onClick={() => setActiveFilter(f)}
                      className={cn(
                        'px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all',
                        activeFilter === f
                          ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                          : 'bg-secondary text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Featured Stories */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {filtered.filter((s) => s.isFeatured).map((story) => (
                  <StoryCard key={story.id} story={story} large />
                ))}
              </div>

              {/* Other Stories Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.filter((s) => !s.isFeatured).map((story) => (
                  <StoryCard key={story.id} story={story} />
                ))}
              </div>

              {filtered.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-muted-foreground">لا توجد نتائج مطابقة</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* CTA */}
        <section className="bg-secondary/30 py-16">
          <div className="container-custom text-center">
            <h2 className="text-2xl md:text-3xl font-black text-foreground mb-3">
              أنت التالي في قائمة التحولات
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              انضم لعملائنا وابدأ رحلة تغيير جسمك وحياتك مع برنامجنا الاحترافي
            </p>
            <Link href="/register">
              <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-2xl px-8 py-6 text-base font-bold shadow-xl shadow-orange-500/25">
                ابدأ تحولك اليوم
              </Button>
            </Link>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}

function StoryCard({ story, large = false }: { story: SuccessStory; large?: boolean }) {
  const beforeImg = resolvePhoto(story.beforePhoto);
  const afterImg = resolvePhoto(story.afterPhoto);
  const hasPhotos = !!(beforeImg || afterImg);
  const hasWeights = story.beforeWeight != null && story.afterWeight != null;
  const diff = hasWeights ? Math.round(Math.abs(story.afterWeight! - story.beforeWeight!) * 10) / 10 : 0;
  const hasFat = story.beforeBodyFat != null && story.afterBodyFat != null;

  if (large) {
    return (
      <div className="bg-card border border-border rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300">
        {hasPhotos && (
          <div className="relative h-72">
            <div className="grid grid-cols-2 h-full">
              <div className="relative bg-secondary">
                {beforeImg && <img loading="lazy" decoding="async" src={beforeImg} alt="قبل" className="w-full h-full object-cover" />}
                <div className="absolute inset-0 bg-black/40" />
                <span className="absolute top-4 right-4 bg-black/70 text-white text-xs font-bold px-3 py-1.5 rounded-xl">قبل</span>
                {story.beforeWeight != null && (
                  <div className="absolute bottom-4 right-4 text-white">
                    <div className="text-xl font-black">{story.beforeWeight} كجم</div>
                    {story.beforeBodyFat != null && (
                      <div className="text-xs opacity-80">{story.beforeBodyFat}% دهون</div>
                    )}
                  </div>
                )}
              </div>
              <div className="relative bg-secondary">
                {afterImg && <img loading="lazy" decoding="async" src={afterImg} alt="بعد" className="w-full h-full object-cover" />}
                <div className="absolute inset-0 bg-black/20" />
                <span className="absolute top-4 left-4 bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl">بعد</span>
                {story.afterWeight != null && (
                  <div className="absolute bottom-4 left-4 text-white">
                    <div className="text-xl font-black">{story.afterWeight} كجم</div>
                    {story.afterBodyFat != null && (
                      <div className="text-xs opacity-80">{story.afterBodyFat}% دهون</div>
                    )}
                  </div>
                )}
              </div>
              <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/50 z-10" />
              {hasWeights && diff > 0 && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 bg-orange-500 text-white text-xs font-black px-2 py-1 rounded-lg shadow-xl">
                  {story.afterWeight! < story.beforeWeight! ? '-' : '+'}
                  {diff} كجم
                </div>
              )}
            </div>
          </div>
        )}

        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-black text-foreground text-lg">{story.clientName}</h3>
            {story.goal && (
              <Badge className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30 text-xs">
                {story.goal}
              </Badge>
            )}
          </div>

          <p className="text-muted-foreground text-sm leading-relaxed mb-4">&quot;{story.story}&quot;</p>

          {(hasFat || story.durationWeeks != null) && (
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
              {hasFat && (
                <div className="text-center">
                  <div className="text-lg font-black text-red-500">{story.beforeBodyFat}%</div>
                  <div className="text-xs text-muted-foreground">دهون قبل</div>
                </div>
              )}
              {hasFat && (
                <div className="text-center bg-green-50 dark:bg-green-500/10 rounded-xl p-2">
                  <div className="text-lg font-black text-green-600 dark:text-green-400">{story.afterBodyFat}%</div>
                  <div className="text-xs text-muted-foreground">دهون بعد</div>
                </div>
              )}
              {story.durationWeeks != null && (
                <div className="text-center">
                  <div className="text-lg font-black text-blue-500">{story.durationWeeks} أسبوع</div>
                  <div className="text-xs text-muted-foreground">مدة التحول</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
      {hasPhotos && (
        <div className="relative h-52">
          <div className="grid grid-cols-2 h-full">
            <div className="relative bg-secondary">
              {beforeImg && <img loading="lazy" decoding="async" src={beforeImg} alt="قبل" className="w-full h-full object-cover" />}
              <div className="absolute inset-0 bg-black/40" />
              <span className="absolute top-3 right-3 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded-lg">قبل</span>
            </div>
            <div className="relative bg-secondary">
              {afterImg && <img loading="lazy" decoding="async" src={afterImg} alt="بعد" className="w-full h-full object-cover" />}
              <span className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-lg">بعد</span>
            </div>
            <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/50 z-10" />
          </div>
        </div>
      )}
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold text-foreground">{story.clientName}</span>
          {story.goal && (
            <Badge variant="secondary" className="text-xs">{story.goal}</Badge>
          )}
        </div>
        {hasWeights && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-red-500 font-bold">{story.beforeWeight} كجم</span>
            <ArrowLeft className="w-3 h-3 text-muted-foreground" />
            <span className="text-green-600 font-bold dark:text-green-400">{story.afterWeight} كجم</span>
            {story.durationWeeks != null && (
              <span className="text-muted-foreground text-xs mr-auto">{story.durationWeeks} أسبوع</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
