'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { CardGridSkeleton, StatCardsSkeleton } from '@/components/dashboard/skeletons';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { cn, formatShortDate } from '@/lib/utils';
import { Trophy, Zap, AlertCircle, Lock, Star, TrendingUp } from 'lucide-react';

type AchievementRow = {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: string;
  earned: boolean;
  earnedDate?: string;
  points: number;
  progress?: { current: number; target: number; met: boolean } | null;
};

const iconMap: Record<string, string> = {
  trophy: '🏆',
  rocket: '🚀',
  zap: '⚡',
  lightning: '⚡',
  flame: '🔥',
  fire: '🔥',
  star: '⭐',
  target: '🎯',
  medal: '🥇',
  crown: '👑',
  dumbbell: '💪',
  muscle: '💪',
  scale: '📉',
  weight: '📉',
  calendar: '📅',
  apple: '🍎',
  nutrition: '🍎',
  chart: '📈',
  trending: '📈',
};

function mapIcon(icon: any): string {
  if (!icon) return '🏆';
  const raw = String(icon);
  if (/^[a-zA-Z_-]+$/.test(raw)) return iconMap[raw.toLowerCase()] || '🏆';
  return raw;
}

function CustomProgress({ value = 0, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`h-2 w-full bg-secondary rounded-full overflow-hidden ${className}`}>
      <div
        className="h-full bg-orange-500 transition-all duration-300"
        style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
      />
    </div>
  );
}

function AchievementCard({ achievement }: { achievement: AchievementRow }) {
  return (
    <div
      className={cn(
        'rounded-2xl p-6 border transition-all duration-200 relative',
        achievement.earned
          ? 'bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10 border-orange-200 dark:border-orange-500/20'
          : 'bg-card border-border opacity-75'
      )}
    >
      {!achievement.earned && (
        <div className="absolute top-4 right-4">
          <Lock className="w-4 h-4 text-muted-foreground/60" />
        </div>
      )}

      <div className="text-5xl mb-4">{achievement.icon}</div>

      <h3 className="font-bold text-foreground mb-2">{achievement.title}</h3>
      <p className="text-sm text-muted-foreground mb-4">{achievement.description}</p>

      {/* Real progress toward the target for auto-earned achievements */}
      {!achievement.earned && achievement.progress && achievement.progress.target > 0 && (
        <div className="mb-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>تقدمك</span>
            <span className="font-bold text-foreground">{achievement.progress.current} / {achievement.progress.target}</span>
          </div>
          <CustomProgress value={(achievement.progress.current / achievement.progress.target) * 100} />
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
          +{achievement.points} نقطة
        </span>
        {achievement.earned ? (
          <span className="text-xs text-green-600 dark:text-green-400 font-medium">
            {achievement.earnedDate ? `حققته في ${formatShortDate(achievement.earnedDate)}` : 'محقق ✓'}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">لم يُحقق بعد</span>
        )}
      </div>
    </div>
  );
}

export default function AchievementsPage() {
  const [list, setList] = useState<AchievementRow[]>([]);
  const [apiPoints, setApiPoints] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      // Primary source: /achievements/mine returns definitions WITH earned
      // state, per-achievement progress and total points in one call.
      if (tokenStore.access) {
        const mine = await api.get<any>('/achievements/mine');
        if (mine && Array.isArray(mine.definitions)) {
          setApiPoints(typeof mine.totalPoints === 'number' ? mine.totalPoints : null);
          setList(mine.definitions.map((d: any) => ({
            id: d.id,
            title: d.title || '',
            description: d.description || '',
            icon: mapIcon(d.icon),
            type: d.type || 'milestone',
            earned: !!d.earned,
            earnedDate: d.earnedAt ? String(d.earnedAt).slice(0, 10) : undefined,
            points: d.points ?? 0,
            progress: d.progress ?? null,
          })));
          return;
        }
      }
      // Fallback (logged out / older API): plain definitions, nothing earned.
      const all = await api.get<any[]>('/achievements', { auth: false });
      if (!Array.isArray(all)) throw new Error('bad shape');
      setList(all.map((a: any) => ({
        id: a.id,
        title: a.title || '',
        description: a.description || '',
        icon: mapIcon(a.icon),
        type: a.type || 'milestone',
        earned: false,
        points: a.points ?? 0,
        progress: null,
      })));
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => { if (!cancelled) await load(); })();
    return () => { cancelled = true; };
  }, [load, reloadKey]);

  const earnedCount = list.filter((a) => a.earned).length;
  const totalPoints = apiPoints ?? list
    .filter((a) => a.earned)
    .reduce((sum, a) => sum + a.points, 0);
  const completionPct = list.length > 0 ? Math.round((earnedCount / list.length) * 100) : 0;

  const displayStats = [
    { label: 'النقاط الإجمالية', value: String(totalPoints), icon: Star, tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    { label: 'الإنجازات المكتملة', value: `${earnedCount} من ${list.length}`, icon: Trophy, tone: 'bg-orange-500/10 text-orange-600 dark:text-orange-400' },
    { label: 'نسبة الإكمال', value: `${completionPct}%`, icon: TrendingUp, tone: 'bg-green-500/10 text-green-600 dark:text-green-400' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <Trophy className="w-6 h-6 text-orange-500" />
            الإنجازات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">تابع إنجازاتك وحقق الأهداف</p>
        </div>

        {loading ? (
          <div className="space-y-6">
            <StatCardsSkeleton count={3} />
            <CardGridSkeleton count={8} className="sm:grid-cols-2 xl:grid-cols-4" />
          </div>
        ) : loadError ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
            <p className="font-bold text-foreground">تعذر تحميل الإنجازات من الخادم</p>
            <p className="text-sm text-muted-foreground">تحقق من اتصالك ثم حاول مرة أخرى</p>
            <Button onClick={() => setReloadKey((k) => k + 1)} variant="outline" className="rounded-xl">
              إعادة المحاولة
            </Button>
          </div>
        ) : (
          <>
            {/* Stats Grid — derived from real API data only */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {displayStats.map((stat, i) => (
                <div key={i} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-md">
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', stat.tone)}>
                    <stat.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-muted-foreground">{stat.label}</div>
                    <div className="mt-0.5 text-2xl font-black tabular-nums text-foreground">{stat.value}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Overall Progress */}
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10 border border-orange-200 dark:border-orange-500/20 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <Zap className="w-5 h-5 text-orange-500" />
                <h2 className="font-bold text-foreground">تقدمك العام في الإنجازات</h2>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">الإنجازات المكتملة</span>
                  <span className="text-sm font-bold text-orange-600 dark:text-orange-400">{earnedCount}/{list.length}</span>
                </div>
                <CustomProgress value={completionPct} />
              </div>
            </div>

            {/* Achievements Grid */}
            <div>
              <h2 className="font-bold text-foreground mb-4">جميع الإنجازات</h2>
              {list.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
                  {list.map((achievement) => (
                    <AchievementCard key={achievement.id} achievement={achievement} />
                  ))}
                </div>
              ) : (
                !loading && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    لا توجد إنجازات معرفة في المنصة بعد.
                  </p>
                )
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
