'use client';

import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import { api } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import type { SuccessStory } from './transformations-section';

/**
 * Testimonials are built from REAL success-story records (GET /stories):
 * the quote is the story's own text, the name is the story's client, and the
 * result badge is computed from the story's recorded weights. There is no
 * testimonials endpoint and no ratings model, so no stars or scores are shown.
 */
export function TestimonialsSection() {
  const [stories, setStories] = useState<SuccessStory[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<SuccessStory[]>('/stories', { auth: false });
        if (!cancelled) setStories(Array.isArray(data) ? data.slice(0, 6) : []);
      } catch {
        if (!cancelled) setStories([]);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // No real stories → no invented testimonials.
  if (stories === null) {
    return (
      <section className="section-padding bg-secondary/20" role="status" aria-label="جاري تحميل قصص النجاح">
        <div className="container-custom" aria-hidden="true">
          <div className="mx-auto mb-14 max-w-md space-y-3"><Skeleton className="mx-auto h-4 w-24" /><Skeleton className="mx-auto h-9 w-64 max-w-full rounded-xl" /><Skeleton className="mx-auto h-4 w-80 max-w-full" /></div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0,1,2].map((i)=>(<div key={i} className="space-y-4 rounded-2xl border border-border bg-card p-6"><Skeleton className="h-8 w-8 rounded-lg" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-3/4" /><div className="flex items-center gap-3 border-t border-border pt-4"><Skeleton className="h-10 w-10 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-3 w-20" /></div></div></div>))}
          </div>
        </div>
      </section>
    );
  }
  if (stories.length === 0) return null;

  return (
    <section className="section-padding bg-secondary/20">
      <div className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            قصص نجاح
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
            ماذا يقول عملاؤنا
          </h2>
          <p className="text-muted-foreground">قصص حقيقية موثقة من عملاء حققوا نتائج فعلية</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stories.map((story) => {
            const hasWeights = story.beforeWeight != null && story.afterWeight != null;
            const diff = hasWeights ? story.afterWeight! - story.beforeWeight! : 0;
            const resultLabel = hasWeights
              ? `${diff > 0 ? '+' : '-'}${Math.round(Math.abs(diff) * 10) / 10} كجم`
              : null;
            return (
              <div
                key={story.id}
                className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col"
              >
                {/* Quote Icon */}
                <div className="w-8 h-8 bg-orange-50 dark:bg-orange-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Quote className="w-4 h-4 text-orange-500" />
                </div>

                {/* Story text (the client's real words from the backend record) */}
                <p className="text-muted-foreground text-sm leading-relaxed mb-5 flex-1">
                  &quot;{story.story}&quot;
                </p>

                {/* Result Badges (computed from the record only) */}
                {(resultLabel || story.durationWeeks != null) && (
                  <div className="flex items-center gap-2 mb-5">
                    {resultLabel && (
                      <span className="bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 text-xs font-bold px-3 py-1.5 rounded-xl border border-green-200 dark:border-green-500/20">
                        {resultLabel}
                      </span>
                    )}
                    {story.durationWeeks != null && (
                      <span className="bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-500/20">
                        {story.durationWeeks} أسبوع
                      </span>
                    )}
                  </div>
                )}

                {/* Author */}
                <div className="flex items-center gap-3 pt-4 border-t border-border">
                  <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-500/20 ring-2 ring-orange-200 dark:ring-orange-500/30 flex items-center justify-center">
                    <span className="font-black text-orange-500 text-sm">
                      {story.clientName.trim().charAt(0)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-foreground text-sm">{story.clientName}</div>
                    {story.goal && (
                      <div className="text-xs text-muted-foreground">{story.goal}</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
