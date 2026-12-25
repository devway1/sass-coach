'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, TrendingDown, TrendingUp, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { api, API_URL } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';

export interface SuccessStory {
  id: string;
  clientName: string;
  beforePhoto?: string | null;
  afterPhoto?: string | null;
  beforeWeight?: number | null;
  afterWeight?: number | null;
  beforeBodyFat?: number | null;
  afterBodyFat?: number | null;
  durationWeeks?: number | null;
  story: string;
  goal?: string | null;
  isFeatured?: boolean;
}

/** Photos may be absolute (Cloudinary) or relative to the API origin (local uploads). */
export function resolvePhoto(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return url;
  const origin = API_URL.replace(/\/api\/?$/, '');
  return url.startsWith('/') ? `${origin}${url}` : `${origin}/${url}`;
}

export function TransformationsSection() {
  const [stories, setStories] = useState<SuccessStory[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<SuccessStory[]>('/stories', { auth: false });
        if (!cancelled) setStories(Array.isArray(data) ? data.slice(0, 3) : []);
      } catch {
        if (!cancelled) setStories([]);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Honest empty state: no published stories (or API down) → no invented transformations.
  if (stories === null) {
    return (
      <section className="section-padding bg-background" role="status" aria-label="جاري تحميل التحولات">
        <div className="container-custom" aria-hidden="true">
          <div className="mb-12 space-y-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-80 max-w-full rounded-xl" /></div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[0,1,2].map((i)=>(<div key={i} className="overflow-hidden rounded-2xl border border-border bg-card"><Skeleton className="h-64 w-full rounded-none" /><div className="space-y-3 p-6"><Skeleton className="h-5 w-36" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-2/3" /></div></div>))}
          </div>
        </div>
      </section>
    );
  }
  if (stories.length === 0) return null;

  return (
    <section className="section-padding bg-background">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
              قبل وبعد
            </p>
            <h2 className="text-3xl md:text-4xl font-black text-foreground">
              تحولات حقيقية لعملاء حقيقيين
            </h2>
          </div>
          <Link
            href="/results"
            className="flex items-center gap-2 text-orange-500 hover:text-orange-600 dark:text-orange-400 font-semibold transition-colors shrink-0"
          >
            مشاهدة جميع التحولات
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {stories.map((item) => {
            const beforeImg = resolvePhoto(item.beforePhoto);
            const afterImg = resolvePhoto(item.afterPhoto);
            const hasWeights = item.beforeWeight != null && item.afterWeight != null;
            const diff = hasWeights ? item.afterWeight! - item.beforeWeight! : 0;
            return (
              <div
                key={item.id}
                className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
              >
                {/* Before/After Images (only when real photos exist) */}
                {(beforeImg || afterImg) && (
                  <div className="relative h-64 overflow-hidden">
                    <div className="grid grid-cols-2 h-full">
                      <div className="relative overflow-hidden bg-secondary">
                        {beforeImg && (
                          <img loading="lazy" decoding="async"
                            src={beforeImg}
                            alt="قبل"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/40" />
                        <span className="absolute top-3 right-3 bg-black/70 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          قبل
                        </span>
                      </div>
                      <div className="relative overflow-hidden bg-secondary">
                        {afterImg && (
                          <img loading="lazy" decoding="async"
                            src={afterImg}
                            alt="بعد"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/20" />
                        <span className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          بعد
                        </span>
                      </div>
                      {/* Divider */}
                      <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/60 z-10" />
                    </div>
                  </div>
                )}

                {/* Info */}
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-foreground">{item.clientName}</h3>
                    {item.goal && (
                      <Badge className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30 text-xs font-semibold">
                        {item.goal}
                      </Badge>
                    )}
                  </div>

                  {hasWeights && (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center bg-secondary/50 rounded-xl p-3">
                        <div className="text-xs text-muted-foreground mb-1">قبل</div>
                        <div className="font-bold text-foreground">{item.beforeWeight} كجم</div>
                      </div>
                      <div className="text-center bg-orange-50 dark:bg-orange-500/10 rounded-xl p-3">
                        <div className="text-xs text-muted-foreground mb-1">الفرق</div>
                        <div className="font-bold text-orange-500 flex items-center justify-center gap-1">
                          {diff <= 0 ? (
                            <TrendingDown className="w-3 h-3" />
                          ) : (
                            <TrendingUp className="w-3 h-3" />
                          )}
                          {Math.round(Math.abs(diff) * 10) / 10}
                        </div>
                      </div>
                      <div className="text-center bg-green-50 dark:bg-green-500/10 rounded-xl p-3">
                        <div className="text-xs text-muted-foreground mb-1">بعد</div>
                        <div className="font-bold text-green-600 dark:text-green-400">
                          {item.afterWeight} كجم
                        </div>
                      </div>
                    </div>
                  )}

                  {item.durationWeeks != null && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>مدة التحول: {item.durationWeeks} أسبوع</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
