'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Users,
  TrendingUp,
  DollarSign,
  Bell,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowLeft,
  BarChart3,
  UserPlus,
  Flame,
  Eye,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const revenueData = [
  { month: 'يناير', revenue: 8500 },
  { month: 'فبراير', revenue: 9200 },
  { month: 'مارس', revenue: 11000 },
  { month: 'أبريل', revenue: 10500 },
  { month: 'مايو', revenue: 12300 },
  { month: 'يونيو', revenue: 14200 },
];

type ClientRow = { name: string; goal: string; weight: string; target: string; progress: number; status: string; lastCheckin: string; avatar: string };

const goalLabels: Record<string, string> = {
  MUSCLE_GAIN: 'بناء عضلات',
  FAT_LOSS: 'حرق دهون',
  BODY_RECOMPOSITION: 'إعادة تشكيل الجسم',
  FITNESS: 'اللياقة',
  COMPETITION: 'منافسات',
};

const fallbackClients: ClientRow[] = [
  { name: 'محمد العتيبي', goal: 'حرق دهون', weight: '86 كجم', target: '78 كجم', progress: 72, status: 'active', lastCheckin: 'اليوم', avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=100' },
  { name: 'سارة الأحمدي', goal: 'خسارة وزن', weight: '68 كجم', target: '60 كجم', progress: 45, status: 'active', lastCheckin: 'أمس', avatar: 'https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?w=100' },
  { name: 'عبدالله الزهراني', goal: 'بناء عضلات', weight: '85 كجم', target: '92 كجم', progress: 60, status: 'active', lastCheckin: 'اليوم', avatar: 'https://images.pexels.com/photos/1547248/pexels-photo-1547248.jpeg?w=100' },
  { name: 'نورة الراشد', goal: 'اللياقة', weight: '65 كجم', target: '58 كجم', progress: 30, status: 'late', lastCheckin: 'منذ 4 أيام', avatar: 'https://images.pexels.com/photos/1121796/pexels-photo-1121796.jpeg?w=100' },
  { name: 'خالد المنصور', goal: 'حرق دهون', weight: '92 كجم', target: '82 كجم', progress: 25, status: 'inactive', lastCheckin: 'منذ أسبوع', avatar: 'https://images.pexels.com/photos/1516680/pexels-photo-1516680.jpeg?w=100' },
];

const pendingTasks = [
  { type: 'checkin', text: 'مراجعة متابعة محمد العتيبي', priority: 'high' },
  { type: 'plan', text: 'تجديد خطة سارة الأحمدي', priority: 'medium' },
  { type: 'message', text: 'رد على رسائل 3 عملاء', priority: 'high' },
  { type: 'review', text: 'مراجعة صور عبدالله الزهراني', priority: 'low' },
];

export function CoachDashboardHome() {
  const [clientsList, setClientsList] = useState<ClientRow[]>(fallbackClients);
  const [analytics, setAnalytics] = useState<{ traineesCount: number; workoutPlans: number; nutritionPlans: number; checkInsCount: number } | null>(null);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await api.get<any>('/coaches/me/trainees');
        const items = Array.isArray(list) ? list : list?.items || [];
        if (!cancelled && items.length > 0) {
          setClientsList(items.map((u: any) => ({
            name: u.fullName,
            goal: goalLabels[u.traineeProfile?.goal] || u.traineeProfile?.goal || '—',
            weight: u.traineeProfile?.currentWeight ? `${u.traineeProfile.currentWeight} كجم` : '—',
            target: u.traineeProfile?.targetWeight ? `${u.traineeProfile.targetWeight} كجم` : '—',
            progress: 0,
            status: u.isActive ? 'active' : 'inactive',
            lastCheckin: '—',
            avatar: u.avatarUrl || 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=100',
          })));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ }
      try {
        const data = await api.get<any>('/coach/analytics');
        if (!cancelled && data && typeof data.traineesCount === 'number') {
          setAnalytics(data);
          setFromApi(true);
        }
      } catch { /* analytics overlay stays off */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const totalClients = analytics ? analytics.traineesCount : fromApi ? clientsList.length : 48;
  const activeClients = fromApi ? clientsList.filter((c) => c.status === 'active').length : 41;
  const plansTotal = analytics ? analytics.workoutPlans + analytics.nutritionPlans : null;
  const statCards = [
    { icon: Users, label: 'إجمالي العملاء', value: String(totalClients), suffix: '', change: fromApi ? 'من حسابك' : '+3 هذا الشهر', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { icon: Flame, label: 'العملاء النشطين', value: String(activeClients), suffix: '', change: fromApi ? 'حسابات مفعّلة' : '85% من الإجمالي', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
    ...(plansTotal !== null
      ? [{ icon: TrendingUp, label: 'الخطط (تدريب + غذاء)', value: String(plansTotal), suffix: '', change: `${analytics!.workoutPlans} تدريبية · ${analytics!.nutritionPlans} غذائية`, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' }]
      : [{ icon: DollarSign, label: 'إيرادات الشهر', value: '14,200', suffix: ' ر.س', change: '+15% عن الشهر الماضي', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' }]),
    ...(analytics
      ? [{ icon: CheckCircle2, label: 'المتابعات المسجلة', value: String(analytics.checkInsCount), suffix: '', change: 'من عملائك', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-500/10' }]
      : [{ icon: AlertCircle, label: 'يحتاجون متابعة', value: '5', suffix: '', change: 'لم يسجلوا هذا الأسبوع', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-500/10' }]),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">لوحة المدرب</h1>
          <p className="text-muted-foreground text-sm mt-0.5">الأربعاء، 4 يونيو 2026</p>
          <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
        </div>
        <Link href="/coach/clients/new">
          <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-lg shadow-orange-500/25">
            <UserPlus className="w-4 h-4 ml-2" />
            إضافة عميل
          </Button>
        </Link>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className={cn('rounded-2xl p-5 border border-border', stat.bg)}>
            <stat.icon className={cn('w-5 h-5 mb-3', stat.color)} />
            <div className="text-2xl font-black text-foreground">
              {stat.value}{stat.suffix}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            <div className={cn('text-xs font-medium mt-2', stat.color)}>{stat.change}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-500" />
              الإيرادات الشهرية
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(value) => [`${value} ر.س`, 'الإيرادات']}
              />
              <Bar dataKey="revenue" fill="#f97316" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pending Tasks */}
        <div className="dashboard-section">
          <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-orange-500" />
            مهام معلّقة
          </h3>
          <div className="space-y-3">
            {pendingTasks.map((task, i) => (
              <div key={i} className={cn(
                'flex items-start gap-3 p-3 rounded-xl border',
                task.priority === 'high'
                  ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'
                  : task.priority === 'medium'
                  ? 'bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/20'
                  : 'bg-secondary/50 border-border'
              )}>
                <div className={cn(
                  'w-2 h-2 rounded-full mt-1.5 shrink-0',
                  task.priority === 'high' ? 'bg-red-500' :
                  task.priority === 'medium' ? 'bg-yellow-500' : 'bg-muted-foreground/40'
                )} />
                <p className="text-sm text-foreground">{task.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Clients Table */}
      <div className="dashboard-section">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-500" />
            قائمة العملاء
          </h3>
          <Link href="/coach/clients">
            <Button variant="ghost" size="sm" className="text-xs text-orange-500 hover:text-orange-600 dark:text-orange-400 h-7">
              عرض الكل
              <ArrowLeft className="w-3 h-3 mr-1" />
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-right">
                <th className="pb-3 text-xs font-semibold text-muted-foreground">العميل</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">الهدف</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">الوزن الحالي</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground">التقدم</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground">الحالة</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground hidden sm:table-cell">آخر متابعة</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clientsList.map((client, i) => (
                <tr key={i} className="hover:bg-secondary/30 transition-colors">
                  <td className="py-3 pl-2">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0">
                        <img src={client.avatar} alt={client.name} className="w-full h-full object-cover" />
                      </div>
                      <span className="font-semibold text-foreground text-sm">{client.name}</span>
                    </div>
                  </td>
                  <td className="py-3 hidden md:table-cell">
                    <Badge variant="secondary" className="text-xs font-medium">{client.goal}</Badge>
                  </td>
                  <td className="py-3 text-sm text-muted-foreground hidden lg:table-cell">
                    {client.weight} → {client.target}
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-500 rounded-full"
                          style={{ width: `${client.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-foreground">{client.progress}%</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <Badge
                      className={cn(
                        'text-xs font-semibold border-none',
                        client.status === 'active'
                          ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                          : client.status === 'late'
                          ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                      )}
                    >
                      {client.status === 'active' ? 'نشط' : client.status === 'late' ? 'متأخر' : 'غير نشط'}
                    </Badge>
                  </td>
                  <td className="py-3 text-xs text-muted-foreground hidden sm:table-cell">{client.lastCheckin}</td>
                  <td className="py-3">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-lg">
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
