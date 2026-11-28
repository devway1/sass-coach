'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Card } from '@/components/ui/card';
import { TrendingUp, Users, CheckCircle, Dumbbell, Utensils } from 'lucide-react';

const clientsData = [
  { month: 'يناير', clients: 5, revenue: 1495 },
  { month: 'فبراير', clients: 8, revenue: 2390 },
  { month: 'مارس', clients: 12, revenue: 3890 },
  { month: 'أبريل', clients: 10, revenue: 3490 },
  { month: 'مايو', clients: 15, revenue: 4890 },
  { month: 'يونيو', clients: 18, revenue: 5890 },
];

const progressData = [
  { name: 'تقدم ممتاز', value: 8, color: '#22c55e' },
  { name: 'تقدم جيد', value: 6, color: '#f97316' },
  { name: 'تقدم متوسط', value: 3, color: '#eab308' },
  { name: 'بدء حديث', value: 2, color: '#3b82f6' },
];

const completionData = [
  { week: 'الأسبوع 1', completion: 95 },
  { week: 'الأسبوع 2', completion: 92 },
  { week: 'الأسبوع 3', completion: 98 },
  { week: 'الأسبوع 4', completion: 85 },
  { week: 'الأسبوع 5', completion: 91 },
  { week: 'الأسبوع 6', completion: 96 },
];

export default function CoachAnalyticsPage() {
  // Fallback demo numbers, replaced by GET /coach/analytics when the API is up.
  const [stats, setStats] = useState({ traineesCount: 19, workoutPlans: 12, nutritionPlans: 9, checkInsCount: 93 });
  const [chartClients, setChartClients] = useState(clientsData);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/coach/analytics');
        if (!cancelled && data && typeof data.traineesCount === 'number') {
          setStats({
            traineesCount: data.traineesCount,
            workoutPlans: data.workoutPlans ?? 0,
            nutritionPlans: data.nutritionPlans ?? 0,
            checkInsCount: data.checkInsCount ?? 0,
          });
          // Feed the real trainees count into the last bar of the growth chart.
          setChartClients((prev) => prev.map((row, i) => (i === prev.length - 1 ? { ...row, clients: data.traineesCount } : row)));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-orange-500" />
            التحليلات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">نظرة عامة على أداؤك وعملائك</p>
          <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
        </div>

        {/* Stats — real values from /coach/analytics when the API is up */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-xs mb-1">إجمالي العملاء</p>
                <p className="text-2xl font-black text-foreground">{stats.traineesCount}</p>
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
                <p className="text-2xl font-black text-green-600 dark:text-green-400">{stats.workoutPlans}</p>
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
                <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{stats.nutritionPlans}</p>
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
                <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{stats.checkInsCount}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-orange-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Clients & Revenue */}
          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">نمو العملاء والإيرادات</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartClients}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                <Bar dataKey="clients" fill="#f97316" name="العملاء" />
                <Bar dataKey="revenue" fill="#3b82f6" name="الإيرادات" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Completion Rate */}
          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">معدل إنجاز العملاء</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={completionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                <Line type="monotone" dataKey="completion" stroke="#22c55e" name="نسبة الإنجاز %" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Client Progress Distribution */}
          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">توزيع التقدم</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={progressData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {progressData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          {/* Performance Summary */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <h3 className="font-bold text-foreground mb-4">ملخص الأداء</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-sm text-muted-foreground">متوسط مدة العضوية</span>
                <span className="font-bold text-foreground">4.2 أشهر</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-sm text-muted-foreground">معدل الاحتفاظ</span>
                <span className="font-bold text-green-600 dark:text-green-400">94%</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-sm text-muted-foreground">الإيرادات الشهرية</span>
                <span className="font-bold text-orange-600 dark:text-orange-400">5,890 ر.س</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-sm text-muted-foreground">متوسط الإيرادات لكل عميل</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">310 ر.س</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-sm text-muted-foreground">عملاء جدد هذا الشهر</span>
                <span className="font-bold text-foreground">3</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CoachLayout>
  );
}
