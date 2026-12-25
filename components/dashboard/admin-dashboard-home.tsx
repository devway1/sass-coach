'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, formatShortDate } from '@/lib/utils';
import {
  Users,
  DollarSign,
  TrendingUp,
  UserCheck,
  Package,
  ShieldCheck,
  Activity,
  Globe,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const PIE_COLORS = ['#3b82f6', '#f97316', '#a855f7', '#22c55e', '#eab308', '#ec4899', '#06b6d4'];

type CoachPerformance = {
  id: string;
  name: string;
  avatarUrl: string | null;
  traineesCount: number;
  confirmedRevenue: number;
  rating: number | null;
};

const ROLE_LABELS: Record<string, string> = {
  TRAINEE: 'عميل',
  COACH: 'مدرب',
  ADMIN: 'مدير',
  SUPER_ADMIN: 'مدير',
};

export function AdminDashboardHome() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // null = endpoint unavailable → the whole widget is hidden (no invented rows).
  const [coachesPerf, setCoachesPerf] = useState<CoachPerformance[] | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await api.get<any>('/admin/stats');
      setStats(data);
    } catch {
      setStats(null);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<CoachPerformance[]>('/admin/coaches/performance');
        if (!cancelled && Array.isArray(data)) setCoachesPerf(data);
      } catch {
        // Endpoint unavailable — widget stays hidden.
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const revenueSeries: { month: string; revenue: number }[] = (stats?.monthlyRevenue || []).map((m: any) => ({
    month: m.month,
    revenue: m.revenue ?? 0,
  }));

  const distributionTotal = (stats?.packageDistribution || []).reduce(
    (sum: number, d: any) => sum + (d.count ?? 0), 0
  );
  const pieData = (stats?.packageDistribution || []).map((d: any, i: number) => ({
    name: d.name,
    value: d.count ?? 0,
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));

  const recentUsers: any[] = stats?.recentUsers || [];

  const dash = '—';

  if (loading && !stats) return <DashboardPageSkeleton variant="home" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">لوحة الإدارة</h1>
          <p className="text-muted-foreground text-sm mt-0.5">نظرة شاملة على المنصة</p>
        </div>
        <div className="flex items-center gap-2">
          {loadError ? (
            <Badge variant="outline" className="border-red-300 text-red-600 dark:text-red-400 font-semibold">
              تعذر تحميل البيانات من الخادم
            </Badge>
          ) : (
            <Badge className="bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30">
              <Activity className="w-3 h-3 ml-1" />
              بيانات حقيقية من الخادم
            </Badge>
          )}
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm text-red-700 dark:text-red-400">
            تعذر تحميل إحصائيات المنصة من الخادم — تحقق من الاتصال ثم حاول مجدداً.
          </p>
          <Button variant="outline" size="sm" onClick={loadStats} className="rounded-lg shrink-0">
            إعادة المحاولة
          </Button>
        </div>
      )}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, label: 'إجمالي المستخدمين', value: stats ? String(stats.totalUsers) : dash, change: stats ? `${stats.totalTrainees} متدرب` : dash, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
          { icon: UserCheck, label: 'الاشتراكات النشطة', value: stats ? String(stats.subscriptions?.active ?? 0) : dash, change: stats ? `${stats.subscriptions?.pending ?? 0} قيد الانتظار` : dash, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
          { icon: DollarSign, label: 'إجمالي الإيرادات المؤكدة', value: stats ? (stats.revenue?.total ?? 0).toLocaleString('ar-EG-u-nu-latn') : dash, suffix: ' ج.م', change: stats ? `${stats.revenue?.confirmedPayments ?? 0} عملية مؤكدة` : dash, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
          { icon: Globe, label: 'المدربين', value: stats ? String(stats.totalCoaches) : dash, change: stats ? `${stats.totalPackages} باقة مفعّلة` : dash, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
        ].map((stat, i) => (
          <div key={i} className={cn('rounded-2xl p-5 border border-border', stat.bg)}>
            <stat.icon className={cn('w-5 h-5 mb-3', stat.color)} />
            <div className="text-2xl font-black text-foreground">
              {stat.value}{stat.suffix}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            <div className={cn('text-xs font-semibold mt-2', stat.color)}>{stat.change}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-orange-500" />
              نمو الإيرادات
            </h3>
          </div>
          {revenueSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis orientation="right" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} dot={{ fill: '#f97316', r: 4 }} name="الإيرادات (ج.م)" isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-16">
              {loading ? 'جاري تحميل البيانات...' : 'لا توجد بيانات إيرادات لعرضها'}
            </p>
          )}
        </div>

        {/* Package Distribution */}
        <div className="dashboard-section">
          <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-500" />
            توزيع الباقات
          </h3>
          {pieData.length > 0 && distributionTotal > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={70} stroke="hsl(var(--card))" strokeWidth={2} isAnimationActive={false}>
                    {pieData.map((entry: any, index: number) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} formatter={(value) => [`${value} اشتراك`, 'العدد']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-3">
                {pieData.map((pkg: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ background: pkg.color }} />
                      <span className="text-foreground font-medium">{pkg.name}</span>
                    </div>
                    <span className="font-bold text-foreground">
                      {pkg.value} ({Math.round((pkg.value / distributionTotal) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-16">
              {loading ? 'جاري تحميل البيانات...' : 'لا توجد اشتراكات نشطة بعد'}
            </p>
          )}
        </div>
      </div>

      <div className={cn('grid gap-6', coachesPerf ? 'lg:grid-cols-2' : 'lg:grid-cols-1')}>
        {/* Coaches Performance — hidden entirely when the endpoint is unavailable */}
        {coachesPerf && (
          <div className="dashboard-section">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-orange-500" />
                أداء المدربين
              </h3>
              <Link href="/admin/dashboard/coaches">
                <Button variant="ghost" size="sm" className="text-xs text-orange-500 h-7">عرض الكل</Button>
              </Link>
            </div>
            <div className="space-y-4">
              {coachesPerf.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">لا توجد بيانات أداء للمدربين بعد</p>
              )}
              {coachesPerf.map((coach) => (
                <div key={coach.id} className="flex items-center gap-4">
                  {coach.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coach.avatarUrl} alt={coach.name} className="w-9 h-9 rounded-xl object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 bg-orange-50 dark:bg-orange-500/20 rounded-xl flex items-center justify-center shrink-0 font-bold text-orange-500">
                      {coach.name?.[0] || '؟'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground text-sm">{coach.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {coach.traineesCount} عميل{coach.rating != null ? ` • ⭐ ${coach.rating}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-foreground text-sm">{(coach.confirmedRevenue ?? 0).toLocaleString('ar-EG-u-nu-latn')} ج.م</div>
                    <div className="text-xs text-muted-foreground mt-0.5">إيرادات مؤكدة</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Registrations */}
        <div className="dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-orange-500" />
              أحدث التسجيلات
            </h3>
            <Link href="/admin/dashboard/clients">
              <Button variant="ghost" size="sm" className="text-xs text-orange-500 h-7">عرض الكل</Button>
            </Link>
          </div>
          <div className="space-y-4">
            {recentUsers.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">
                {loading ? 'جاري تحميل البيانات...' : 'لا توجد تسجيلات لعرضها'}
              </p>
            )}
            {recentUsers.map((u: any) => (
              <div key={u.id} className="flex items-center gap-4">
                {u.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={u.avatarUrl} alt={u.fullName} className="w-9 h-9 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-9 h-9 bg-secondary rounded-xl flex items-center justify-center shrink-0 font-bold text-foreground">
                    {u.fullName?.[0] || '؟'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground text-sm">{u.fullName}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatShortDate(u.createdAt)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <Badge
                    className={cn(
                      'text-xs',
                      u.role === 'COACH'
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'
                        : u.role === 'ADMIN' || u.role === 'SUPER_ADMIN'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                    )}
                  >
                    {ROLE_LABELS[u.role] || u.role}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Admin Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { href: '/admin/dashboard/clients', icon: Users, label: 'إدارة العملاء', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
          { href: '/admin/dashboard/coaches', icon: UserCheck, label: 'إدارة المدربين', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
          { href: '/admin/dashboard/packages', icon: Package, label: 'إدارة الباقات', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
          { href: '/admin/dashboard/payments', icon: DollarSign, label: 'المدفوعات', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
        ].map((action, i) => (
          <Link key={i} href={action.href}>
            <div className={cn(
              'rounded-2xl p-4 border border-border text-center hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer',
              action.bg
            )}>
              <action.icon className={cn('w-6 h-6 mx-auto mb-2', action.color)} />
              <p className="text-xs font-semibold text-foreground">{action.label}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
