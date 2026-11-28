'use client';

import { useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  Scale,
  Target,
  Calendar,
  TrendingDown,
  TrendingUp,
  Utensils,
  Dumbbell,
  MessageCircle,
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowLeft,
  Flame,
  Award,
  Zap,
  BarChart3,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

const weightData = [
  { week: 'أ1', weight: 95 },
  { week: 'أ2', weight: 93.5 },
  { week: 'أ3', weight: 92.8 },
  { week: 'أ4', weight: 91 },
  { week: 'أ5', weight: 90.2 },
  { week: 'أ6', weight: 88.5 },
  { week: 'أ7', weight: 87.3 },
  { week: 'أ8', weight: 86.1 },
];

const nutritionComplianceData = [
  { day: 'الأحد', compliance: 95 },
  { day: 'الاثنين', compliance: 88 },
  { day: 'الثلاثاء', compliance: 100 },
  { day: 'الأربعاء', compliance: 75 },
  { day: 'الخميس', compliance: 92 },
  { day: 'الجمعة', compliance: 60 },
  { day: 'السبت', compliance: 85 },
];

const todayMeals = [
  { name: 'الإفطار', time: '08:00', calories: 450, status: 'completed', items: 'بيض + خبر أسمر + خضار' },
  { name: 'وجبة متوسطة', time: '11:00', calories: 200, status: 'completed', items: 'تفاحة + مكسرات' },
  { name: 'الغداء', time: '14:00', calories: 650, status: 'current', items: 'أرز + دجاج + سلطة' },
  { name: 'وجبة ما بعد التمرين', time: '18:00', calories: 300, status: 'pending', items: 'بروتين + موز' },
  { name: 'العشاء', time: '21:00', calories: 400, status: 'pending', items: 'سمك + خضار مطبوخ' },
];

const todayExercises = [
  { name: 'بنش برس', sets: '4×12', weight: '80 كجم', status: 'completed' },
  { name: 'كابل فلاي', sets: '3×15', weight: '20 كجم', status: 'completed' },
  { name: 'دمبل برس', sets: '3×12', weight: '30 كجم', status: 'current' },
  { name: 'دمبل فلاي', sets: '3×15', weight: '15 كجم', status: 'pending' },
  { name: 'بوليه تريسيبس', sets: '4×15', weight: '25 كجم', status: 'pending' },
];

const achievements = [
  { title: '7 أيام متتالية', icon: '🔥', earned: true },
  { title: 'خسارة 5 كجم', icon: '⚡', earned: true },
  { title: 'أول متابعة', icon: '⭐', earned: true },
  { title: '30 يوم التزام', icon: '🏆', earned: false },
];

export function ClientDashboardHome() {
  const [activeTab, setActiveTab] = useState<'nutrition' | 'training'>('nutrition');
  const [realWeight, setRealWeight] = useState<number | null>(null);
  const [subInfo, setSubInfo] = useState<{ packageName?: string; endDate?: string } | null>(null);
  const [noActiveSub, setNoActiveSub] = useState(false);
  const [planInfo, setPlanInfo] = useState<{ title: string; firstDay?: string; exerciseCount?: number } | null>(null);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); return; }
      const [subs, checkIns, plans] = await Promise.allSettled([
        api.get<any>('/subscriptions'),
        api.get<any[]>('/check-ins'),
        api.get<any[]>('/workout-plans'),
      ]);
      if (cancelled) return;
      let anyOk = false;

      if (subs.status === 'fulfilled') {
        anyOk = true;
        const items = Array.isArray(subs.value) ? subs.value : subs.value?.items || [];
        const active = items.find((s: any) => s.status === 'ACTIVE');
        if (active) {
          setSubInfo({
            packageName: active.package?.name,
            endDate: active.endDate ? String(active.endDate).slice(0, 10) : undefined,
          });
        } else {
          setNoActiveSub(true);
        }
      }
      if (checkIns.status === 'fulfilled' && Array.isArray(checkIns.value) && checkIns.value.length > 0) {
        anyOk = true;
        const latest = [...checkIns.value].sort((a: any, b: any) => (b.weekNumber ?? 0) - (a.weekNumber ?? 0))[0];
        if (latest?.weight) setRealWeight(latest.weight);
      }
      if (plans.status === 'fulfilled' && Array.isArray(plans.value) && plans.value.length > 0) {
        anyOk = true;
        const plan = plans.value.find((p: any) => p.status === 'ACTIVE' || p.isActive) || plans.value[0];
        const firstDay = Array.isArray(plan?.days) ? plan.days[0] : null;
        setPlanInfo({
          title: plan.title,
          firstDay: firstDay ? firstDay.name || firstDay.dayName || firstDay.focus : undefined,
          exerciseCount: firstDay?.exercises?.length,
        });
      }
      setFromApi(anyOk);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const currentWeight = realWeight ?? 86.1;
  const targetWeight = 80;
  const startWeight = 95;
  const progress = Math.round(((startWeight - currentWeight) / (startWeight - targetWeight)) * 100);
  const lost = (startWeight - currentWeight).toFixed(1);
  const remaining = (currentWeight - targetWeight).toFixed(1);

  return (
    <div className="space-y-6">
      {(loading || !fromApi) && (
        <div>{loading ? <LoadingNote /> : <DemoBadge />}</div>
      )}
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">
            مرحباً، محمد! 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">الأسبوع 8 من البرنامج - استمر على هذا النهج!</p>
        </div>
        <div className="flex items-center gap-2">
          {fromApi && noActiveSub ? (
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30 font-semibold">
              <div className="w-1.5 h-1.5 bg-amber-500 rounded-full ml-1.5" />
              لا يوجد اشتراك نشط حالياً
            </Badge>
          ) : (
            <Badge className="bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30 font-semibold">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full ml-1.5 animate-pulse" />
              اشتراك نشط{subInfo?.packageName ? ` — ${subInfo.packageName}` : ''}{subInfo?.endDate ? ` حتى ${subInfo.endDate}` : ''}
            </Badge>
          )}
          <Link href="/dashboard/progress">
            <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs">
              تسجيل المتابعة الأسبوعية
            </Button>
          </Link>
        </div>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Scale,
            label: 'الوزن الحالي',
            value: `${currentWeight} كجم`,
            change: `-${lost} كجم`,
            changeType: 'good',
            bg: 'bg-blue-50 dark:bg-blue-500/10',
            iconColor: 'text-blue-500',
          },
          {
            icon: Target,
            label: 'الوزن المستهدف',
            value: `${targetWeight} كجم`,
            change: `${remaining} كجم متبقي`,
            changeType: 'info',
            bg: 'bg-orange-50 dark:bg-orange-500/10',
            iconColor: 'text-orange-500',
          },
          {
            icon: Calendar,
            label: 'أيام البرنامج',
            value: '56 يوم',
            change: '90 يوم إجمالي',
            changeType: 'info',
            bg: 'bg-purple-50 dark:bg-purple-500/10',
            iconColor: 'text-purple-500',
          },
          {
            icon: Flame,
            label: 'التزام هذا الأسبوع',
            value: '86%',
            change: '+5% عن الأسبوع الماضي',
            changeType: 'good',
            bg: 'bg-green-50 dark:bg-green-500/10',
            iconColor: 'text-green-500',
          },
        ].map((stat, i) => (
          <div key={i} className={cn('rounded-2xl p-5 border border-border', stat.bg)}>
            <div className="flex items-start justify-between mb-3">
              <stat.icon className={cn('w-5 h-5', stat.iconColor)} />
              <span className={cn(
                'text-xs font-medium px-2 py-0.5 rounded-lg',
                stat.changeType === 'good'
                  ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                  : 'bg-secondary text-muted-foreground'
              )}>
                {stat.change}
              </span>
            </div>
            <div className="text-2xl font-black text-foreground">{stat.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Progress Bar */}
      <div className="dashboard-section">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-foreground">تقدم الهدف</h3>
            <p className="text-xs text-muted-foreground">من {startWeight} كجم إلى {targetWeight} كجم</p>
          </div>
          <div className="text-2xl font-black text-orange-500">{progress}%</div>
        </div>
        <div className="relative h-4 bg-secondary rounded-full overflow-hidden">
          <div
            className="absolute inset-y-0 right-0 bg-gradient-to-l from-orange-500 to-orange-400 rounded-full transition-all duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
          <span>خسرت {lost} كجم</span>
          <span>{remaining} كجم متبقي</span>
        </div>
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
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={weightData}>
              <defs>
                <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis domain={[83, 97]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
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
          <div className="grid grid-cols-2 gap-3">
            {achievements.map((ach, i) => (
              <div
                key={i}
                className={cn(
                  'rounded-xl p-3 text-center border',
                  ach.earned
                    ? 'bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/20'
                    : 'bg-secondary/50 border-border opacity-50'
                )}
              >
                <div className="text-2xl mb-1">{ach.icon}</div>
                <div className={cn(
                  'text-xs font-semibold',
                  ach.earned ? 'text-yellow-700 dark:text-yellow-400' : 'text-muted-foreground'
                )}>
                  {ach.title}
                </div>
              </div>
            ))}
          </div>

          {/* Streak */}
          <div className="mt-4 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-xl p-4 text-center">
            <div className="text-3xl font-black text-orange-500">7</div>
            <div className="text-xs text-orange-600 dark:text-orange-400 font-semibold">يوم متتالي 🔥</div>
          </div>
        </div>
      </div>

      {/* Today's Plan */}
      <div className="dashboard-section">
        {/* Tabs */}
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
            {/* Total Calories */}
            <div className="flex items-center justify-between bg-secondary/50 rounded-xl p-3 mb-4">
              <span className="text-sm font-medium text-muted-foreground">المجموع اليوم</span>
              <div className="flex items-center gap-3">
                <span className="text-sm font-black text-foreground">650 / 2000 سعرة</span>
                <div className="w-20 h-2 bg-secondary rounded-full overflow-hidden">
                  <div className="w-[33%] h-full bg-orange-500 rounded-full" />
                </div>
              </div>
            </div>

            {todayMeals.map((meal, i) => (
              <div
                key={i}
                className={cn(
                  'flex items-center gap-4 p-4 rounded-xl border transition-all',
                  meal.status === 'completed'
                    ? 'bg-green-50 dark:bg-green-500/5 border-green-200 dark:border-green-500/20 opacity-75'
                    : meal.status === 'current'
                    ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-500 ring-1 ring-orange-500/30'
                    : 'bg-secondary/30 border-border'
                )}
              >
                <div>
                  {meal.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : meal.status === 'current' ? (
                    <Flame className="w-5 h-5 text-orange-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-muted-foreground/40" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground text-sm">{meal.name}</span>
                    {meal.status === 'current' && (
                      <Badge className="bg-orange-500 text-white text-xs h-4 px-1.5 shadow-none">الآن</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{meal.items}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-foreground">{meal.calories} سعرة</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                    <Clock className="w-3 h-3" />
                    {meal.time}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'training' && (
          <div className="space-y-3">
            {/* Today's focus */}
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-3 mb-4 flex items-center gap-3">
              <Dumbbell className="w-5 h-5 text-blue-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">{planInfo ? planInfo.title : 'يوم الصدر والترايسيبس'}</p>
                <p className="text-xs text-muted-foreground">
                  {planInfo
                    ? `${planInfo.firstDay || 'أول يوم تدريبي'}${planInfo.exerciseCount ? ` - ${planInfo.exerciseCount} تمارين` : ''}`
                    : '5 تمارين - 45 دقيقة تقريباً'}
                </p>
              </div>
            </div>

            {todayExercises.map((ex, i) => (
              <div
                key={i}
                className={cn(
                  'flex items-center gap-4 p-4 rounded-xl border transition-all',
                  ex.status === 'completed'
                    ? 'bg-green-50 dark:bg-green-500/5 border-green-200 dark:border-green-500/20 opacity-75'
                    : ex.status === 'current'
                    ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-500 ring-1 ring-orange-500/30'
                    : 'bg-secondary/30 border-border'
                )}
              >
                <div>
                  {ex.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : ex.status === 'current' ? (
                    <Zap className="w-5 h-5 text-orange-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-muted-foreground/40" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-foreground text-sm">{ex.name}</div>
                  <div className="text-xs text-muted-foreground">{ex.sets} • {ex.weight}</div>
                </div>
                {ex.status === 'current' && (
                  <Button size="sm" className="h-8 bg-orange-500 hover:bg-orange-600 text-white text-xs rounded-lg">
                    سجّل
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { href: '/dashboard/messages', icon: MessageCircle, label: 'رسالة للمدرب', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10', badge: '3' },
          { href: '/dashboard/progress', icon: Scale, label: 'تسجيل الوزن', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
          { href: '/dashboard/ai-coach', icon: Flame, label: 'سؤال للـ AI', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
          { href: '/dashboard/training', icon: Dumbbell, label: 'برنامج اليوم', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
        ].map((action, i) => (
          <Link key={i} href={action.href}>
            <div className={cn(
              'rounded-2xl p-4 border border-border text-center hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer relative',
              action.bg
            )}>
              {action.badge && (
                <span className="absolute top-2 left-2 w-5 h-5 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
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
