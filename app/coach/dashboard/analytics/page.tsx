'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, Users, CheckCircle, Dumbbell, Utensils, AlertCircle } from 'lucide-react';
import { formatMonthLabel } from '@/lib/utils';

type Analytics = {
  traineesCount: number;
  workoutPlans: number;
  nutritionPlans: number;
  checkInsCount: number;
  /** Added by the backend: last months with new clients + confirmed revenue. */
  monthlySeries?: { month: string; clients: number; revenue: number }[];
};

export default function CoachAnalyticsPage() {
  const [stats, setStats] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<Analytics>('/coach/analytics');
      if (data && typeof data.traineesCount === 'number') {
        setStats({
          traineesCount: data.traineesCount,
          workoutPlans: data.workoutPlans ?? 0,
          nutritionPlans: data.nutritionPlans ?? 0,
          checkInsCount: data.checkInsCount ?? 0,
          monthlySeries: Array.isArray(data.monthlySeries)
            ? data.monthlySeries.map((r) => ({
                month: formatMonthLabel(String(r.month ?? '')),
                clients: Number(r.clients) || 0,
                revenue: Number(r.revenue) || 0,
              }))
            : undefined,
        });
      } else {
        setError('وصلت استجابة غير متوقعة من الخادم.');
      }
    } catch {
      setError('تعذر تحميل التحليلات من الخادم. تحقق من الاتصال وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const series = stats?.monthlySeries ?? [];

  if (loading && !stats) {
    return (
      <CoachLayout>
        <DashboardPageSkeleton variant="home" />
      </CoachLayout>
    );
  }

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <TrendingUp className="w-6 h-6 text-orange-500" />
            التحليلات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">نظرة عامة على أداؤك وعملائك</p>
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

        {/* Stats — all from GET /coach/analytics */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-xs mb-1">إجمالي العملاء</p>
                <p className="text-2xl font-black text-foreground">{stats ? stats.traineesCount : '—'}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-500" />
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-xs mb-1">الخطط التدريبية</p>
                <p className="text-2xl font-black text-green-600 dark:text-green-400">{stats ? stats.workoutPlans : '—'}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Dumbbell className="w-6 h-6 text-green-500" />
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-xs mb-1">الخطط الغذائية</p>
                <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{stats ? stats.nutritionPlans : '—'}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <Utensils className="w-6 h-6 text-orange-500" />
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-xs mb-1">المتابعات المسجلة</p>
                <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{stats ? stats.checkInsCount : '—'}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-orange-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Monthly clients & revenue — real series from the backend */}
        <Card className="p-6 border border-border rounded-2xl">
          <h3 className="font-bold text-foreground mb-4">نمو العملاء والإيرادات شهريًا</h3>
          {series.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                <Bar dataKey="clients" fill="#f97316" name="العملاء" />
                <Bar dataKey="revenue" fill="#3b82f6" name="الإيرادات (ج.م)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
              {loading ? 'جاري تحميل البيانات الشهرية...' : 'لا توجد بيانات شهرية متاحة بعد'}
            </div>
          )}
        </Card>
      </div>
    </CoachLayout>
  );
}
