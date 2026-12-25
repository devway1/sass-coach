'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, getMyTrainees, getTraineeCheckIns, type CoachTrainee } from '@/lib/api';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, formatMonthLabel } from '@/lib/utils';
import {
  Users,
  TrendingUp,
  Bell,
  CheckCircle2,
  BarChart3,
  Flame,
  Eye,
  AlertCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';

const fmtEGP = (v: number) => `${v.toLocaleString('en-US')} ج.م`;

/** Revenue chart tooltip — platform-styled card instead of the default box. */
function RevenueTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-lg">
      <p className="text-xs font-bold text-foreground mb-0.5">{label}</p>
      <p className="text-sm font-black text-orange-500">{fmtEGP(Number(payload[0].value) || 0)}</p>
    </div>
  );
}

type ClientRow = {
  id: string;
  name: string;
  goal: string;
  weightNow: string;
  target: string;
  /** Real progress toward the target weight (0-100), null when it cannot be computed from real data. */
  progress: number | null;
  status: 'active' | 'inactive';
  lastCheckin: string;
  avatar: string | null;
};

type PendingReview = {
  checkInId: string;
  traineeId: string;
  traineeName: string;
  weekNumber: number;
  createdAt: string;
};

type PendingChangeRequest = {
  id: string;
  traineeId: string;
  traineeName: string;
  planType: string;
  planTitle: string | null;
  createdAt: string;
};

type Analytics = { traineesCount: number; workoutPlans: number; nutritionPlans: number; checkInsCount: number };
type MonthlyRevenue = { month: string; revenue: number; payments: number };

const goalLabels: Record<string, string> = {
  MUSCLE_GAIN: 'بناء عضلات',
  FAT_LOSS: 'حرق دهون',
  BODY_RECOMPOSITION: 'إعادة تشكيل الجسم',
  FITNESS: 'اللياقة',
  COMPETITION: 'منافسات',
};

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Progress toward the target weight, computed only from real data:
 * first recorded check-in weight -> latest check-in weight -> profile target.
 * Returns null when any of the three is missing (we never invent a number).
 */
function computeProgress(checkIns: { weight: number }[], targetWeight?: number | null): number | null {
  if (!targetWeight || checkIns.length === 0) return null;
  const start = checkIns[checkIns.length - 1].weight; // API returns newest first
  const current = checkIns[0].weight;
  if (start === targetWeight) return null;
  const pct = ((start - current) / (start - targetWeight)) * 100;
  if (!isFinite(pct)) return null;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function CoachDashboardHome() {
  const router = useRouter();
  const [clientsList, setClientsList] = useState<ClientRow[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [monthlySeries, setMonthlySeries] = useState<MonthlyRevenue[] | null>(null);
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [pendingChangeRequests, setPendingChangeRequests] = useState<PendingChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    let trainees: CoachTrainee[] = [];
    try {
      trainees = await getMyTrainees();
    } catch {
      setError('تعذر تحميل بياناتك من الخادم. تحقق من الاتصال وحاول مرة أخرى.');
      setLoading(false);
      return;
    }

    // Per-trainee check-ins drive the real progress, last check-in date and
    // the pending-review list. A single trainee failing must not sink the page.
    const checkInsByTrainee = new Map<string, Awaited<ReturnType<typeof getTraineeCheckIns>>>();
    await Promise.all(
      trainees.map(async (t) => {
        try {
          checkInsByTrainee.set(t.id, await getTraineeCheckIns(t.id));
        } catch {
          checkInsByTrainee.set(t.id, []);
        }
      })
    );

    setClientsList(
      trainees.map((u) => {
        const checkIns = checkInsByTrainee.get(u.id) || [];
        const latest = checkIns[0];
        const weightNow = latest?.weight ?? u.traineeProfile?.currentWeight ?? null;
        return {
          id: u.id,
          name: u.fullName,
          goal: goalLabels[u.traineeProfile?.goal] || u.traineeProfile?.goal || '—',
          weightNow: weightNow != null ? `${weightNow} كجم` : '—',
          target: u.traineeProfile?.targetWeight ? `${u.traineeProfile.targetWeight} كجم` : '—',
          progress: computeProgress(checkIns, u.traineeProfile?.targetWeight),
          status: (u as any).isActive === false ? 'inactive' : 'active',
          lastCheckin: fmtDate(latest?.createdAt),
          avatar: u.avatarUrl || null,
        } as ClientRow;
      })
    );

    const pending: PendingReview[] = [];
    for (const t of trainees) {
      for (const c of checkInsByTrainee.get(t.id) || []) {
        if (!c.coachFeedback || !String(c.coachFeedback).trim()) {
          pending.push({
            checkInId: c.id,
            traineeId: t.id,
            traineeName: t.fullName,
            weekNumber: c.weekNumber,
            createdAt: c.createdAt,
          });
        }
      }
    }
    pending.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setPendingReviews(pending);

    try {
      const data = await api.get<Analytics>('/coach/analytics');
      if (data && typeof data.traineesCount === 'number') setAnalytics(data);
    } catch { /* counters stay as placeholders */ }

    try {
      const rev = await api.get<any>('/coach/revenue');
      if (rev && Array.isArray(rev.monthlySeries)) {
        setMonthlySeries(
          rev.monthlySeries.map((r: any) => ({
            month: formatMonthLabel(String(r.month ?? '')),
            revenue: Number(r.revenue) || 0,
            payments: Number(r.payments) || 0,
          }))
        );
      }
    } catch { /* chart stays in its empty state */ }

    // Pending plan change requests («طلبات تعديل») across his trainees.
    try {
      const rows = await api.get<any>('/plan-change-requests?status=PENDING');
      const list = Array.isArray(rows) ? rows : rows?.items || [];
      setPendingChangeRequests(
        list.map((r: any) => ({
          id: r.id,
          traineeId: r.traineeId,
          traineeName: r.trainee?.fullName || 'متدرب',
          planType: r.planType,
          planTitle: r.planTitle ?? null,
          createdAt: r.createdAt,
        }))
      );
    } catch { /* widget stays in its empty state */ }

    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const todayLabel = new Date().toLocaleDateString('ar-EG-u-nu-latn', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const activeClients = clientsList.filter((c) => c.status === 'active').length;
  const revenueTotal = (monthlySeries || []).reduce((sum, m) => sum + (m.revenue || 0), 0);
  const revenueBest = (monthlySeries || []).reduce<MonthlyRevenue | null>(
    (best, m) => (!best || m.revenue > best.revenue ? m : best),
    null
  );
  const revenueAvg = monthlySeries && monthlySeries.length > 0
    ? Math.round(revenueTotal / monthlySeries.length)
    : 0;
  const statCards = [
    { icon: Users, label: 'إجمالي العملاء', value: analytics ? String(analytics.traineesCount) : '—', change: 'مرتبطون بحسابك', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { icon: Flame, label: 'العملاء النشطون', value: loading ? '—' : String(activeClients), change: 'حسابات مفعّلة', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
    { icon: TrendingUp, label: 'الخطط (تدريب + غذاء)', value: analytics ? String(analytics.workoutPlans + analytics.nutritionPlans) : '—', change: analytics ? `${analytics.workoutPlans} تدريبية · ${analytics.nutritionPlans} غذائية` : '', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
    { icon: CheckCircle2, label: 'المتابعات المسجلة', value: analytics ? String(analytics.checkInsCount) : '—', change: 'من عملائك', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-500/10' },
  ];

  if (loading && !analytics) return <DashboardPageSkeleton variant="home" />;

  return (
    <div className="space-y-6">
      {/* Header — no «إضافة عميل» button: coaches cannot create accounts
          (admin-only); the old button linked to /coach/clients/new, a route
          that never existed (404). */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">لوحة المدرب</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{todayLabel}</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/10">
          <p className="text-sm text-red-700 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </p>
          <Button variant="outline" size="sm" className="rounded-lg shrink-0" onClick={load}>
            إعادة المحاولة
          </Button>
        </div>
      )}

      {/* Key Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className={cn('rounded-2xl p-5 border border-border', stat.bg)}>
            <stat.icon className={cn('w-5 h-5 mb-3', stat.color)} />
            <div className="text-2xl font-black text-foreground">{stat.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            {stat.change && <div className={cn('text-xs font-medium mt-2', stat.color)}>{stat.change}</div>}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Revenue Chart — real monthly series from GET /coach/revenue */}
        <div className="lg:col-span-2 dashboard-section flex flex-col">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-500" />
              الإيرادات الشهرية
            </h3>
            {monthlySeries && monthlySeries.length > 0 && (
              <span className="text-xs font-semibold text-muted-foreground">
                إجمالي آخر {monthlySeries.length} أشهر:{' '}
                <span className="text-foreground font-black">{fmtEGP(revenueTotal)}</span>
              </span>
            )}
          </div>
          {monthlySeries && monthlySeries.length > 0 ? (
            <>
              <div className="flex-1 min-h-[230px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries} margin={{ top: 22, right: 6, left: 0, bottom: 0 }} barCategoryGap="26%">
                    <defs>
                      <linearGradient id="coachRevenueBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="100%" stopColor="#ea580c" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="hsl(var(--border))" strokeOpacity={0.55} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                      tickMargin={10}
                    />
                    <YAxis
                      orientation="right"
                      width={44}
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => v.toLocaleString('en-US')}
                    />
                    <Tooltip content={<RevenueTooltip />} cursor={{ fill: 'hsl(var(--secondary))', opacity: 0.35 }} />
                    <Bar
                      dataKey="revenue"
                      fill="url(#coachRevenueBar)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={44}
                      background={{ fill: 'hsl(var(--secondary))', opacity: 0.45, radius: 8 } as any}
                    >
                      <LabelList
                        dataKey="revenue"
                        position="top"
                        formatter={(v: any) => (Number(v) > 0 ? Number(v).toLocaleString('en-US') : '')}
                        style={{ fontSize: 11, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 flex-wrap border-t border-border mt-3 pt-3 text-xs text-muted-foreground">
                <span>
                  أعلى شهر:{' '}
                  <span className="font-bold text-foreground">
                    {revenueBest && revenueBest.revenue > 0 ? `${revenueBest.month} · ${fmtEGP(revenueBest.revenue)}` : '—'}
                  </span>
                </span>
                <span>
                  المتوسط الشهري:{' '}
                  <span className="font-bold text-foreground">{fmtEGP(revenueAvg)}</span>
                </span>
                <span className="mr-auto">مدفوعات مؤكدة فقط</span>
              </div>
            </>
          ) : (
            <div className="h-[230px] flex items-center justify-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
              {loading ? 'جاري تحميل بيانات الإيرادات...' : 'لا توجد بيانات إيرادات شهرية بعد'}
            </div>
          )}
        </div>

        {/* Pending check-in reviews — composed from real check-ins without coach feedback */}
        <div className="dashboard-section">
          <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-orange-500" />
            متابعات بانتظار المراجعة
            {pendingReviews.length > 0 && (
              <Badge className="bg-red-500/[0.15] text-red-600 dark:text-red-400 border-none text-xs">{pendingReviews.length}</Badge>
            )}
          </h3>
          <div className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">جاري التحميل...</p>
            ) : pendingReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد متابعات بانتظار المراجعة — كل المتابعات تم الرد عليها.</p>
            ) : (
              pendingReviews.slice(0, 6).map((task) => (
                <Link
                  key={task.checkInId}
                  href={`/coach/dashboard/check-ins?traineeId=${task.traineeId}`}
                  className="flex items-start gap-3 p-3 rounded-xl border bg-secondary/50 border-border hover:bg-secondary transition-colors"
                >
                  <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-orange-500" />
                  <div className="min-w-0">
                    <p className="text-sm text-foreground">مراجعة متابعة {task.traineeName} — الأسبوع {task.weekNumber}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{fmtDate(task.createdAt)}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Pending plan change requests — deep-links into the trainee's review page */}
      <div className="dashboard-section">
        <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-orange-500" />
          طلبات تعديل بانتظار الرد
          {pendingChangeRequests.length > 0 && (
            <Badge className="bg-red-500/[0.15] text-red-600 dark:text-red-400 border-none text-xs">{pendingChangeRequests.length}</Badge>
          )}
        </h3>
        <div className="space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground">جاري التحميل...</p>
          ) : pendingChangeRequests.length === 0 ? (
            <p className="text-sm text-muted-foreground">لا توجد طلبات تعديل بانتظار الرد.</p>
          ) : (
            pendingChangeRequests.slice(0, 6).map((r) => (
              <Link
                key={r.id}
                href={`/coach/dashboard/check-ins?traineeId=${r.traineeId}`}
                className="flex items-start gap-3 p-3 rounded-xl border bg-secondary/50 border-border hover:bg-secondary transition-colors"
              >
                <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-orange-500" />
                <div className="min-w-0">
                  <p className="text-sm text-foreground">
                    طلب تعديل {r.planType === 'NUTRITION' ? 'خطة غذائية' : 'برنامج تدريبي'} — {r.traineeName}
                    {r.planTitle ? ` · ${r.planTitle}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{fmtDate(r.createdAt)}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Clients Table — the table below already lists all of the coach's
          clients; the old «عرض الكل» link pointed at /coach/clients, a route
          that never existed (404), so it was removed. */}
      <div className="dashboard-section">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-500" />
            قائمة العملاء
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-right">
                <th className="pb-3 text-xs font-semibold text-muted-foreground">العميل</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">الهدف</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">الوزن الحالي</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">الوزن المستهدف</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground">التقدم</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground">الحالة</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden sm:table-cell">آخر متابعة</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clientsList.map((client) => (
                <tr key={client.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="py-3 pl-2">
                    <div className="flex items-center gap-3">
                      {client.avatar ? (
                        <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0">
                          <img src={client.avatar} alt={client.name} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded-xl shrink-0 bg-orange-500/[0.15] text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-sm">
                          {client.name.charAt(0)}
                        </div>
                      )}
                      <span className="font-semibold text-foreground text-sm">{client.name}</span>
                    </div>
                  </td>
                  <td className="py-3 hidden md:table-cell">
                    <Badge variant="secondary" className="text-xs font-medium">{client.goal}</Badge>
                  </td>
                  <td className="py-3 text-sm text-muted-foreground hidden lg:table-cell">{client.weightNow}</td>
                  <td className="py-3 text-sm text-muted-foreground hidden lg:table-cell">{client.target}</td>
                  <td className="py-3">
                    {client.progress !== null ? (
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-orange-500 rounded-full"
                            style={{ width: `${client.progress}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-foreground">{client.progress}%</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">لا توجد بيانات كافية</span>
                    )}
                  </td>
                  <td className="py-3">
                    <Badge
                      className={cn(
                        'text-xs font-semibold border-none',
                        client.status === 'active'
                          ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                      )}
                    >
                      {client.status === 'active' ? 'نشط' : 'غير نشط'}
                    </Badge>
                  </td>
                  <td className="py-3 text-xs text-muted-foreground hidden sm:table-cell">{client.lastCheckin}</td>
                  <td className="py-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 rounded-lg"
                      aria-label={`عرض تفاصيل ${client.name}`}
                      onClick={() => router.push(`/coach/dashboard/trainees/${client.id}`)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {!loading && clientsList.length === 0 && !error && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    لا يوجد عملاء مرتبطون بك بعد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
