'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { useAuthStore } from '@/store';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Scale,
  Target,
  CalendarCheck,
  Utensils,
  Dumbbell,
  MessageCircle,
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  Clock,
  ClipboardList,
} from 'lucide-react';
import Link from 'next/link';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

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

function fmtDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Picks the workout day for "today" from a plan.
 * Days come ordered by (weekNumber, dayNumber) from the API. When the plan
 * has a startDate we derive the current week and rotate through that week's
 * days; otherwise we fall back to the first day. The returned label states
 * honestly which rule was used.
 */
function pickTodayDay(plan: any): { day: any | null; label: string } {
  const days: any[] = Array.isArray(plan?.days) ? plan.days : [];
  if (days.length === 0) return { day: null, label: '' };
  if (plan.startDate) {
    const start = new Date(plan.startDate);
    if (!isNaN(start.getTime())) {
      const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.max(0, Math.floor((today.getTime() - startDay.getTime()) / 86400000));
      const weekNumber = Math.floor(diffDays / 7) + 1;
      const weekDays = days.filter((d: any) => (d.weekNumber ?? 1) === weekNumber);
      if (weekDays.length > 0) {
        return {
          day: weekDays[diffDays % weekDays.length],
          label: `الأسبوع ${weekNumber} من الخطة — محسوب من تاريخ البدء ${fmtDate(plan.startDate)}`,
        };
      }
      return { day: days[days.length - 1], label: 'آخر يوم في الخطة — تجاوزت أسابيع الخطة الحالية' };
    }
  }
  return { day: days[0], label: 'أول يوم في الخطة' };
}

function SectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
      <AlertCircle className="w-6 h-6 text-destructive" />
      <p className="text-sm text-muted-foreground">تعذر تحميل البيانات من الخادم</p>
      <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs" onClick={onRetry}>
        إعادة المحاولة
      </Button>
    </div>
  );
}

export function ClientDashboardHome() {
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<'nutrition' | 'training'>('nutrition');
  const [loading, setLoading] = useState(true);
  const [allFailed, setAllFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [progress, setProgress] = useState<any | null>(null);
  const [progressFailed, setProgressFailed] = useState(false);
  const [lastCheckInDate, setLastCheckInDate] = useState<string>('');

  const [subsLoaded, setSubsLoaded] = useState(false);
  const [subsFailed, setSubsFailed] = useState(false);
  const [activeSub, setActiveSub] = useState<any | null>(null);
  const [hasPendingSub, setHasPendingSub] = useState(false);

  const [earned, setEarned] = useState<any[]>([]);
  const [pointsFromApi, setPointsFromApi] = useState<number | null>(null);
  const [nutritionPlan, setNutritionPlan] = useState<any | null>(null);
  const [workoutPlan, setWorkoutPlan] = useState<any | null>(null);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [eligibility, setEligibility] = useState<any | null>(null);
  const [completeness, setCompleteness] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setAllFailed(false);
    if (!tokenStore.access) { setLoading(false); setAllFailed(true); return; }
    const [prog, checkIns, subs, mine, nutrition, workout, convs, elig, comp] = await Promise.allSettled([
      api.get<any>('/trainees/me/progress'),
      api.get<any[]>('/check-ins'),
      api.get<any>('/subscriptions'),
      api.get<any>('/achievements/mine'),
      api.get<any[]>('/nutrition-plans'),
      api.get<any[]>('/workout-plans'),
      api.get<any[]>('/conversations'),
      api.get<any>('/check-ins/eligibility'),
      api.get<any>('/trainees/me/completeness'),
    ]);

    const results = [prog, checkIns, subs, mine, nutrition, workout, convs];
    if (elig.status === 'fulfilled') setEligibility(elig.value);
    if (comp.status === 'fulfilled') setCompleteness(comp.value);
    if (results.every((r) => r.status === 'rejected')) {
      setAllFailed(true);
      setLoading(false);
      return;
    }

    if (prog.status === 'fulfilled') {
      setProgress(prog.value);
      setProgressFailed(false);
    } else {
      setProgressFailed(true);
    }

    if (checkIns.status === 'fulfilled' && Array.isArray(checkIns.value) && checkIns.value.length > 0) {
      const latest = [...checkIns.value].sort(
        (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0];
      setLastCheckInDate(fmtDate(latest?.createdAt));
    } else {
      setLastCheckInDate('');
    }

    if (subs.status === 'fulfilled') {
      const items = Array.isArray(subs.value) ? subs.value : subs.value?.items || [];
      setActiveSub(items.find((s: any) => s.status === 'ACTIVE') || null);
      setHasPendingSub(items.some((s: any) => s.status === 'PENDING'));
      setSubsLoaded(true);
      setSubsFailed(false);
    } else {
      setSubsFailed(true);
    }

    if (mine.status === 'fulfilled') {
      // /achievements/mine returns { earned, totalPoints, definitions } —
      // older shape was a bare array; support both.
      if (Array.isArray(mine.value)) {
        setEarned(mine.value);
      } else if (mine.value && Array.isArray(mine.value.earned)) {
        setEarned(mine.value.earned);
        if (typeof mine.value.totalPoints === 'number') setPointsFromApi(mine.value.totalPoints);
      }
    }
    if (nutrition.status === 'fulfilled' && Array.isArray(nutrition.value)) {
      setNutritionPlan(
        nutrition.value.find((p: any) => p.status === 'ACTIVE') || nutrition.value[0] || null
      );
    }
    if (workout.status === 'fulfilled' && Array.isArray(workout.value)) {
      setWorkoutPlan(
        workout.value.find((p: any) => p.status === 'ACTIVE') || workout.value[0] || null
      );
    }
    if (convs.status === 'fulfilled' && Array.isArray(convs.value)) {
      setUnreadTotal(convs.value.reduce((sum: number, c: any) => sum + (c.unreadCount ?? 0), 0));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => { if (!cancelled) await load(); })();
    return () => { cancelled = true; };
  }, [load, reloadKey]);

  const retry = () => setReloadKey((k) => k + 1);

  const firstName = (user?.full_name || '').trim().split(/\s+/)[0] || '';

  const profile = progress?.profile ?? null;
  const summary = progress?.summary ?? null;
  const currentWeight: number | null = summary?.currentWeight ?? profile?.currentWeight ?? null;
  const startWeight: number | null = summary?.startWeight ?? null;
  const targetWeight: number | null = profile?.targetWeight ?? null;
  const weightChange: number | null = typeof summary?.weightChange === 'number' ? summary.weightChange : null;
  const checkInsCount: number = summary?.checkInsCount ?? 0;

  const weightSeries: { week: string; weight: number }[] = Array.isArray(progress?.weightSeries)
    ? progress.weightSeries.map((p: any) => ({ week: `أ${p.week}`, weight: p.weight }))
    : [];

  const goalPct =
    startWeight != null && currentWeight != null && targetWeight != null && startWeight !== targetWeight
      ? Math.min(100, Math.max(0, Math.round(((startWeight - currentWeight) / (startWeight - targetWeight)) * 100)))
      : null;

  const totalPoints = pointsFromApi ?? earned.reduce((sum, m: any) => sum + (m.achievement?.points ?? 0), 0);

  const programWeek = (() => {
    if (!profile?.startDate) return null;
    const start = new Date(profile.startDate);
    if (isNaN(start.getTime())) return null;
    const diffDays = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
    return Math.floor(diffDays / 7) + 1;
  })();

  const todayPick = pickTodayDay(workoutPlan);
  const nutritionMeals: any[] = Array.isArray(nutritionPlan?.meals) ? nutritionPlan.meals : [];

  if (loading) return <DashboardPageSkeleton variant="home" />;

  if (!loading && allFailed) {
    return (
      <div className="dashboard-section">
        <SectionError onRetry={retry} />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">
            مرحباً{firstName ? `، ${firstName}` : ''}! 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {programWeek ? `الأسبوع ${programWeek} من برنامجك — واصل التقدم!` : 'لوحة متابعة تقدمك وخططك اليومية'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {subsFailed ? (
            <Badge variant="outline" className="font-semibold text-muted-foreground">
              تعذر تحميل حالة الاشتراك
            </Badge>
          ) : subsLoaded && activeSub ? (
            <Badge className="bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30 font-semibold">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full ml-1.5 animate-pulse" />
              اشتراك نشط{activeSub.package?.name ? ` — ${activeSub.package.name}` : ''}{activeSub.endDate ? ` حتى ${fmtDate(activeSub.endDate)}` : ''}
            </Badge>
          ) : subsLoaded && hasPendingSub ? (
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30 font-semibold">
              <div className="w-1.5 h-1.5 bg-amber-500 rounded-full ml-1.5" />
              اشتراك قيد التفعيل — بانتظار تأكيد الدفع
            </Badge>
          ) : subsLoaded ? (
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30 font-semibold">
              <div className="w-1.5 h-1.5 bg-amber-500 rounded-full ml-1.5" />
              لا يوجد اشتراك نشط حالياً
            </Badge>
          ) : null}
          {subsLoaded && !activeSub && !hasPendingSub && (
            <Link href="/dashboard/subscription">
              <Button size="sm" className="rounded-xl h-8 text-xs bg-orange-500 hover:bg-orange-600 text-white font-bold">
                اشترك الآن
              </Button>
            </Link>
          )}
          {/* Weekly check-in button exists ONLY when the backend says the
              trainee may record one now: active subscription + package with
              weekly follow-up + no check-in yet this week (spec item 21). */}
          {eligibility?.allowed && (
            <Link href="/dashboard/progress">
              <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs">
                تسجيل المتابعة الأسبوعية
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Incomplete-data banner (spec item 7) — stays until 100% */}
      {completeness && !completeness.isComplete && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-3 flex-1">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <p className="text-sm text-foreground">
              <b>بياناتك ناقصة ({completeness.percent}%)</b>
              <span className="text-muted-foreground"> — أكمل بياناتك عشان مدربك يقدر يبني لك أفضل خطة: {[...(completeness.missingEssential || []), ...(completeness.missingOther || [])].length} بند ناقص.</span>
            </p>
          </div>
          <Link href="/dashboard/profile">
            <Button size="sm" className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shrink-0">إكمال البيانات</Button>
          </Link>
        </div>
      )}

      {/* Key Stats — all values come from the API */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Scale,
            label: 'الوزن الحالي',
            value: currentWeight != null ? `${currentWeight} كجم` : '—',
            change:
              checkInsCount >= 2 && weightChange != null
                ? `${weightChange > 0 ? '+' : ''}${weightChange.toFixed(1)} كجم منذ أول متابعة`
                : checkInsCount === 1
                ? 'أول متابعة مسجلة'
                : 'لا توجد متابعات بعد',
            bg: 'bg-blue-50 dark:bg-blue-500/10',
            iconColor: 'text-blue-500',
          },
          {
            icon: Target,
            label: 'الوزن المستهدف',
            value: targetWeight != null ? `${targetWeight} كجم` : '—',
            change:
              targetWeight != null && currentWeight != null
                ? currentWeight - targetWeight > 0
                  ? `${(currentWeight - targetWeight).toFixed(1)} كجم متبقي`
                  : 'وصلت إلى وزنك المستهدف 🎉'
                : 'لم يُحدد هدف بعد',
            bg: 'bg-orange-50 dark:bg-orange-500/10',
            iconColor: 'text-orange-500',
          },
          {
            icon: CalendarCheck,
            label: 'المتابعات المسجلة',
            value: progress ? `${checkInsCount}` : '—',
            change: lastCheckInDate ? `آخر متابعة ${lastCheckInDate}` : 'لا توجد متابعات بعد',
            bg: 'bg-purple-50 dark:bg-purple-500/10',
            iconColor: 'text-purple-500',
          },
          {
            icon: Award,
            label: 'نقاط الإنجازات',
            value: `${totalPoints}`,
            change: `${earned.length} إنجاز محقق`,
            bg: 'bg-green-50 dark:bg-green-500/10',
            iconColor: 'text-green-500',
          },
        ].map((stat, i) => (
          <div key={i} className={cn('rounded-2xl p-5 border border-border', stat.bg)}>
            <div className="flex items-start justify-between mb-3">
              <stat.icon className={cn('w-5 h-5', stat.iconColor)} />
              <span className="text-xs font-medium px-2 py-0.5 rounded-lg bg-secondary text-muted-foreground">
                {stat.change}
              </span>
            </div>
            <div className="text-2xl font-black text-foreground">{stat.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Goal Progress */}
      <div className="dashboard-section">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-foreground">تقدم الهدف</h3>
            {goalPct != null && (
              <p className="text-xs text-muted-foreground">من {startWeight} كجم إلى {targetWeight} كجم</p>
            )}
          </div>
          {goalPct != null && <div className="text-2xl font-black text-orange-500">{goalPct}%</div>}
        </div>
        {progressFailed ? (
          <SectionError onRetry={retry} />
        ) : goalPct != null ? (
          <>
            <div className="relative h-4 bg-secondary rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 right-0 bg-gradient-to-l from-orange-500 to-orange-400 rounded-full transition-all duration-1000"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
              <span>
                {weightChange != null && weightChange !== 0
                  ? weightChange < 0
                    ? `خسرت ${Math.abs(weightChange).toFixed(1)} كجم`
                    : `زدت ${weightChange.toFixed(1)} كجم`
                  : 'لا تغيير في الوزن بعد'}
              </span>
              <span>
                {currentWeight != null && targetWeight != null && currentWeight - targetWeight > 0
                  ? `${(currentWeight - targetWeight).toFixed(1)} كجم متبقي`
                  : 'وصلت للهدف'}
              </span>
            </div>
          </>
        ) : (
          !loading && (
            <p className="text-sm text-muted-foreground">
              لعرض تقدم الهدف نحتاج وزن البداية ووزنك الحالي ووزناً مستهدفاً في ملفك — ستظهر النسبة هنا تلقائياً بعد أول متابعة وتحديد الهدف مع مدربك.
            </p>
          )
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Weight Chart */}
        <div className="lg:col-span-2 dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-500" />
              منحنى الوزن
            </h3>
            <Link href="/dashboard/progress">
              <Button variant="ghost" size="sm" className="text-xs text-orange-500 hover:text-orange-600 dark:text-orange-400 h-7">
                التفاصيل
                <ArrowLeft className="w-3 h-3 mr-1" />
              </Button>
            </Link>
          </div>
          {progressFailed ? (
            <SectionError onRetry={retry} />
          ) : weightSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={weightSeries}>
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis
                  domain={[(dataMin: number) => Math.floor(dataMin - 2), (dataMax: number) => Math.ceil(dataMax + 2)]}
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value} كجم`, 'الوزن']}
                />
                <Area
                  type="monotone"
                  dataKey="weight"
                  stroke="#f97316"
                  strokeWidth={2.5}
                  fill="url(#weightGrad)"
                  dot={{ fill: '#f97316', r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            !loading && (
              <p className="text-sm text-muted-foreground py-8 text-center">
                لا توجد بيانات وزن بعد — أضف متابعتك الأسبوعية الأولى ليظهر منحنى وزنك هنا.
              </p>
            )
          )}
        </div>

        {/* Achievements */}
        <div className="dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-500" />
              الإنجازات
            </h3>
            <Link href="/dashboard/achievements">
              <Button variant="ghost" size="sm" className="text-xs text-orange-500 h-7">عرض الكل</Button>
            </Link>
          </div>
          {earned.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {earned.slice(0, 4).map((m: any) => (
                <div
                  key={m.id}
                  className="rounded-xl p-3 text-center border bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/20"
                >
                  <div className="text-2xl mb-1">{mapIcon(m.achievement?.icon)}</div>
                  <div className="text-xs font-semibold text-yellow-700 dark:text-yellow-400">
                    {m.achievement?.title || 'إنجاز'}
                  </div>
                  {typeof m.achievement?.points === 'number' && (
                    <div className="text-[11px] text-muted-foreground mt-0.5">+{m.achievement.points} نقطة</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            !loading && (
              <p className="text-sm text-muted-foreground py-4 text-center">
                لا توجد إنجازات محققة بعد — ستظهر إنجازاتك هنا فور تحقيقها.
              </p>
            )
          )}
          {earned.length > 0 && (
            <div className="mt-4 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-xl p-4 text-center">
              <div className="text-3xl font-black text-orange-500">{totalPoints}</div>
              <div className="text-xs text-orange-600 dark:text-orange-400 font-semibold">نقطة من {earned.length} إنجاز 🏆</div>
            </div>
          )}
        </div>
      </div>

      {/* Today's Plan */}
      <div className="dashboard-section">
        <div className="flex gap-2 mb-5">
          <button
            onClick={() => setActiveTab('nutrition')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all',
              activeTab === 'nutrition'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                : 'bg-secondary text-muted-foreground hover:text-foreground'
            )}
          >
            <Utensils className="w-4 h-4" />
            وجبات اليوم
          </button>
          <button
            onClick={() => setActiveTab('training')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all',
              activeTab === 'training'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                : 'bg-secondary text-muted-foreground hover:text-foreground'
            )}
          >
            <Dumbbell className="w-4 h-4" />
            تمارين اليوم
          </button>
        </div>

        {activeTab === 'nutrition' && (
          <div className="space-y-3">
            {nutritionPlan ? (
              <>
                <div className="flex items-center justify-between bg-secondary/50 rounded-xl p-3 mb-4">
                  <span className="text-sm font-medium text-muted-foreground">{nutritionPlan.title}</span>
                  <span className="text-sm font-black text-foreground">
                    إجمالي الخطة اليومية: {nutritionPlan.totalCalories ?? 0} سعرة
                  </span>
                </div>
                {nutritionMeals.length > 0 ? (
                  nutritionMeals.map((meal: any) => (
                    <div key={meal.id} className="flex items-center gap-4 p-4 rounded-xl border bg-secondary/30 border-border">
                      <Utensils className="w-5 h-5 text-orange-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-foreground text-sm">{meal.name}</span>
                        {Array.isArray(meal.foods) && meal.foods.length > 0 && (
                          <p className="text-xs text-muted-foreground truncate">
                            {meal.foods.map((f: any) => f.name).join(' + ')}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-foreground">{meal.calories ?? 0} سعرة</div>
                        {meal.time && (
                          <div className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                            <Clock className="w-3 h-3" />
                            {meal.time}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-6">خطتك الغذائية لا تحتوي على وجبات بعد — سيضيفها مدربك قريباً</p>
                )}
              </>
            ) : (
              !loading && (
                <p className="text-sm text-muted-foreground text-center py-6">
                  لا توجد خطة غذائية مخصصة لك بعد — ستظهر وجباتك هنا بمجرد أن يضيف مدربك خطتك.
                </p>
              )
            )}
          </div>
        )}

        {activeTab === 'training' && (
          <div className="space-y-3">
            {workoutPlan && todayPick.day ? (
              <>
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-3 mb-4 flex items-center gap-3">
                  <Dumbbell className="w-5 h-5 text-blue-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                      {workoutPlan.title} — {todayPick.day.name}{todayPick.day.focus ? ` (${todayPick.day.focus})` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">{todayPick.label}</p>
                  </div>
                </div>
                {(todayPick.day.exercises || []).map((ex: any) => (
                  <div key={ex.id} className="flex items-center gap-4 p-4 rounded-xl border bg-secondary/30 border-border">
                    <Dumbbell className="w-5 h-5 text-muted-foreground/60 shrink-0" />
                    <div className="flex-1">
                      <div className="font-semibold text-foreground text-sm">{ex.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {ex.sets} × {ex.reps}
                        {ex.restSeconds ? ` • راحة ${ex.restSeconds} ث` : ''}
                      </div>
                    </div>
                  </div>
                ))}
                {(todayPick.day.exercises || []).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">هذا اليوم لا يحتوي على تمارين في خطتك</p>
                )}
              </>
            ) : (
              !loading && (
                <p className="text-sm text-muted-foreground text-center py-6">
                  لا توجد خطة تدريبية مخصصة لك بعد — ستظهر تمارينك هنا بمجرد أن يضيف مدربك خطتك.
                </p>
              )
            )}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { href: '/dashboard/messages', icon: MessageCircle, label: 'رسالة للمدرب', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10', badge: unreadTotal > 0 ? String(unreadTotal) : undefined },
          { href: '/dashboard/progress', icon: Scale, label: 'تسجيل الوزن', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10', badge: undefined },
          { href: '/dashboard/ai-coach', icon: ClipboardList, label: 'اسأل عن بياناتك', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10', badge: undefined },
          { href: '/dashboard/training', icon: Dumbbell, label: 'برنامج اليوم', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10', badge: undefined },
        ].map((action, i) => (
          <Link key={i} href={action.href}>
            <div className={cn(
              'rounded-2xl p-4 border border-border text-center hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer relative',
              action.bg
            )}>
              {action.badge && (
                <span className="absolute top-2 left-2 min-w-5 h-5 px-1 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {action.badge}
                </span>
              )}
              <action.icon className={cn('w-6 h-6 mx-auto mb-2', action.color)} />
              <p className="text-xs font-semibold text-foreground">{action.label}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
