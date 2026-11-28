'use client';

import { useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Trophy, Star, Zap, TrendingUp, Calendar, Lock } from 'lucide-react';

type AchievementRow = {
  id: string | number;
  title: string;
  description: string;
  icon: string;
  type: string;
  earned: boolean;
  earnedDate?: string;
  progress?: number;
  points: number;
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

const fallbackAchievements: AchievementRow[] = [
  {
    id: 1,
    title: 'البداية الحقيقية',
    description: 'أكمل جلسة تدريب واحدة',
    icon: '🚀',
    type: 'workout',
    earned: true,
    earnedDate: '2026-05-01',
    points: 10,
  },
  {
    id: 2,
    title: 'الأسبوع الأول',
    description: 'أكمل جميع جلسات التدريب في الأسبوع الأول',
    icon: '⚡',
    type: 'streak',
    earned: true,
    earnedDate: '2026-05-07',
    points: 50,
  },
  {
    id: 3,
    title: 'التزام راسخ',
    description: 'حافظ على التزام 4 أسابيع متتالية',
    icon: '💪',
    type: 'streak',
    earned: true,
    earnedDate: '2026-05-28',
    points: 100,
  },
  {
    id: 4,
    title: 'الأول من نوعه',
    description: 'فقد 5 كيلو',
    icon: '📉',
    type: 'weight',
    earned: true,
    earnedDate: '2026-05-15',
    points: 75,
  },
  {
    id: 5,
    title: 'على الطريق الصحيح',
    description: 'فقد 10 كيلو',
    icon: '🎯',
    type: 'weight',
    earned: false,
    progress: 67,
    points: 150,
  },
  {
    id: 6,
    title: 'الهدف النهائي',
    description: 'فقد 20 كيلو',
    icon: '🏆',
    type: 'weight',
    earned: false,
    progress: 33,
    points: 250,
  },
  {
    id: 7,
    title: 'الشهر الممتاز',
    description: 'أكمل جميع الجلسات في شهر واحد',
    icon: '📅',
    type: 'workout',
    earned: false,
    progress: 25,
    points: 200,
  },
  {
    id: 8,
    title: 'التغذية المثالية',
    description: 'الالتزام بخطة التغذية 90% لمدة أسبوع',
    icon: '🍎',
    type: 'nutrition',
    earned: false,
    progress: 0,
    points: 120,
  },
];

const fallbackStats = [
  {
    label: 'النقاط الإجمالية',
    value: '235',
    icon: '⭐',
  },
  {
    label: 'الإنجازات المكتملة',
    value: '4',
    icon: '🏆',
  },
  {
    label: 'الرتبة',
    value: 'الفضة',
    icon: '🥈',
  },
  {
    label: 'التقدم الشهري',
    value: '67%',
    icon: '📈',
  },
];

function AchievementCard({ achievement }: any) {
  return (
    <div
      className={cn(
        'rounded-2xl p-6 border transition-all duration-200',
        achievement.earned
          ? 'bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10 border-orange-200 dark:border-orange-500/20'
          : 'bg-card border-border opacity-75'
      )}
    >
      {/* Badge Status */}
      {!achievement.earned && (
        <div className="absolute top-4 right-4">
          <Lock className="w-4 h-4 text-muted-foreground/60" />
        </div>
      )}

      {/* Icon */}
      <div className="text-5xl mb-4">{achievement.icon}</div>

      {/* Title & Description */}
      <h3 className="font-bold text-foreground mb-2">{achievement.title}</h3>
      <p className="text-sm text-muted-foreground mb-4">{achievement.description}</p>

      {/* Points */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
          +{achievement.points} نقطة
        </span>
        {achievement.earned && (
          <span className="text-xs text-green-600 dark:text-green-400 font-medium">
            حققت في {achievement.earnedDate}
          </span>
        )}
      </div>

      {/* Progress Bar */}
      {!achievement.earned && achievement.progress > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">التقدم</span>
            <span className="text-xs font-semibold text-foreground">{achievement.progress}%</span>
          </div>
          <CustomProgress value={achievement.progress} />
        </div>
      )}

      {/* Locked Status */}
      {!achievement.earned && achievement.progress === 0 && (
        <div className="text-xs text-muted-foreground text-center py-2">
          قريباً...
        </div>
      )}
    </div>
  );
}

export default function AchievementsPage() {
  const [list, setList] = useState<AchievementRow[]>(fallbackAchievements);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all = await api.get<any[]>('/achievements', { auth: false });
        if (!Array.isArray(all)) throw new Error('bad shape');
        let earnedMap = new Map<string, string>();
        if (tokenStore.access) {
          try {
            const mine = await api.get<any[]>('/achievements/mine');
            if (Array.isArray(mine)) {
              mine.forEach((m: any) => {
                const aid = m.achievement?.id || m.achievementId;
                if (aid) earnedMap.set(aid, m.earnedAt ? String(m.earnedAt).slice(0, 10) : '');
              });
            }
          } catch { /* not logged in — all shown as unearned */ }
        }
        if (!cancelled) {
          setList(all.map((a: any) => ({
            id: a.id,
            title: a.title || '',
            description: a.description || '',
            icon: mapIcon(a.icon),
            type: a.type || 'milestone',
            earned: earnedMap.has(a.id),
            earnedDate: earnedMap.get(a.id) || undefined,
            progress: 0,
            points: a.points ?? 0,
          })));
          setFromApi(true);
        }
      } catch { /* API down — demo data stays, labelled */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const earnedCount = list.filter((a) => a.earned).length;
  const totalPoints = list
    .filter((a) => a.earned)
    .reduce((sum, a) => sum + a.points, 0);
  const completionPct = list.length > 0 ? Math.round((earnedCount / list.length) * 100) : 0;

  const displayStats = fromApi
    ? [
        { label: 'النقاط الإجمالية', value: String(totalPoints), icon: '⭐' },
        { label: 'الإنجازات المكتملة', value: String(earnedCount), icon: '🏆' },
        {
          label: 'الرتبة',
          value: totalPoints >= 500 ? 'الذهبية' : totalPoints >= 200 ? 'الفضة' : totalPoints >= 50 ? 'البرونزية' : 'البداية',
          icon: '🥈',
        },
        { label: 'التقدم الشهري', value: `${completionPct}%`, icon: '📈' },
      ]
    : fallbackStats;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Trophy className="w-6 h-6 text-orange-500" />
            الإنجازات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">تابع إنجازاتك وحقق الأهداف</p>
          <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {displayStats.map((stat, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-4 text-center">
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className="text-xs text-muted-foreground mb-1">{stat.label}</div>
              <div className="text-xl font-black text-foreground">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Progress Section */}
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10 border border-orange-200 dark:border-orange-500/20 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Zap className="w-5 h-5 text-orange-500" />
            <h2 className="font-bold text-foreground">تقدمك في هذا الشهر</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">الإنجازات المكتملة</span>
              <span className="text-sm font-bold text-orange-600 dark:text-orange-400">{earnedCount}/{list.length}</span>
            </div>
            <CustomProgress value={completionPct} />

            <p className="text-xs text-muted-foreground mt-3">
              أنت تسير بشكل رائع! استمر في الالتزام والعمل الجاد لتحقيق المزيد من الإنجازات.
            </p>
          </div>
        </div>

        {/* Achievements Grid */}
        <div>
          <h2 className="font-bold text-foreground mb-4">جميع الإنجازات</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
            {list.map((achievement) => (
              <AchievementCard key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </div>

        {/* Streaks Section */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="w-5 h-5 text-green-500" />
            <h2 className="font-bold text-foreground">سلاسل الإنجاز</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-secondary/30 rounded-xl p-4">
              <p className="text-sm text-muted-foreground mb-2">السلسلة الحالية</p>
              <p className="text-3xl font-black text-green-600 dark:text-green-400">28</p>
              <p className="text-xs text-muted-foreground mt-1">يوم متتالي</p>
            </div>

            <div className="bg-secondary/30 rounded-xl p-4">
              <p className="text-sm text-muted-foreground mb-2">أطول سلسلة</p>
              <p className="text-3xl font-black text-orange-600 dark:text-orange-400">35</p>
              <p className="text-xs text-muted-foreground mt-1">يوم متتالي</p>
            </div>

            <div className="bg-secondary/30 rounded-xl p-4">
              <p className="text-sm text-muted-foreground mb-2">الأسابيع المكتملة</p>
              <p className="text-3xl font-black text-blue-600 dark:text-blue-400">4</p>
              <p className="text-xs text-muted-foreground mt-1">من أصل 12</p>
            </div>
          </div>
        </div>

        {/* Leaderboard Info */}
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <Star className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-blue-700 dark:text-blue-400 mb-1">ترتيبك العام</h3>
              <p className="text-sm text-blue-600 dark:text-blue-300">
                أنت في المرتبة 45 من 250 عضو نشط. استمر في العمل لتصل إلى أعلى الترتيب!
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
