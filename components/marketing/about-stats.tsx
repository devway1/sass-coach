'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';

interface PlatformStats {
  traineesCount: number;
  coachesCount: number;
  successStoriesCount: number;
  blogPostsCount: number;
}

// About-page counters from GET /stats only — hidden entirely if the API
// is unreachable, never replaced with invented numbers.
export function AboutStats() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<PlatformStats>('/stats', { auth: false });
        if (!cancelled && data) setStats(data);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (!stats) {
    if (failed) return null;
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8" role="status" aria-label="جاري تحميل إحصائيات المنصة" aria-hidden="true">
        {[0,1,2,3].map((i)=>(<div key={i} className="space-y-2"><Skeleton className="mx-auto h-9 w-16 rounded-lg bg-white/20" /><Skeleton className="mx-auto h-3.5 w-24 bg-white/20" /></div>))}
      </div>
    );
  }

  const items = [
    { value: String(stats.traineesCount), label: 'متدرب مسجل' },
    { value: String(stats.coachesCount), label: 'مدرب محترف' },
    { value: String(stats.successStoriesCount), label: 'قصة نجاح موثقة' },
    { value: String(stats.blogPostsCount), label: 'مقال منشور' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
      {items.map((stat, i) => (
        <div key={i}>
          <div className="text-3xl font-black text-orange-400 mb-1">{stat.value}</div>
          <div className="text-gray-300 text-sm">{stat.label}</div>
        </div>
      ))}
    </div>
  );
}
