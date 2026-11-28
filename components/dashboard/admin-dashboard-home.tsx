'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, formatCurrency } from '@/lib/utils';
import {
  Users,
  DollarSign,
  BarChart3,
  TrendingUp,
  ArrowLeft,
  UserCheck,
  Package,
  AlertTriangle,
  ShieldCheck,
  Eye,
  Activity,
  Globe,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const revenueData = [
  { month: 'يناير', revenue: 52000, clients: 38 },
  { month: 'فبراير', revenue: 61000, clients: 42 },
  { month: 'مارس', revenue: 75000, clients: 48 },
  { month: 'أبريل', revenue: 68000, clients: 45 },
  { month: 'مايو', revenue: 89000, clients: 55 },
  { month: 'يونيو', revenue: 102000, clients: 62 },
];

const packageData = [
  { name: 'الأساسية', value: 25, color: '#3b82f6' },
  { name: 'الاحترافية', value: 55, color: '#f97316' },
  { name: 'النخبة', value: 20, color: '#a855f7' },
];

const coaches = [
  { name: 'أحمد المدرب', clients: 48, revenue: 14200, rating: 4.9, status: 'active' },
  { name: 'سلمى التدريب', clients: 35, revenue: 10500, rating: 4.8, status: 'active' },
  { name: 'محمود رياضي', clients: 28, revenue: 8400, rating: 4.7, status: 'active' },
];

const recentUsers = [
  { name: 'فيصل الحربي', role: 'client', package: 'الاحترافية', joined: 'منذ ساعة', avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=100' },
  { name: 'لمياء السعيد', role: 'client', package: 'الأساسية', joined: 'منذ 3 ساعات', avatar: 'https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?w=100' },
  { name: 'طارق الشهري', role: 'coach', package: '-', joined: 'أمس', avatar: 'https://images.pexels.com/photos/1547248/pexels-photo-1547248.jpeg?w=100' },
];

export function AdminDashboardHome() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/admin/stats');
        if (!cancelled && data) setStats(data);
      } catch {
        // API unavailable or not logged in as admin — static demo data stays, clearly labelled.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const liveRevenueData =
    stats?.monthlyRevenue?.map((m: any) => ({ month: m.month, revenue: m.revenue, clients: 0 })) || revenueData;
  const liveRecentUsers =
    stats?.recentUsers?.map((u: any) => ({
      name: u.fullName,
      role: u.role === 'COACH' ? 'coach' : 'client',
      package: '-',
      joined: new Date(u.createdAt).toLocaleDateString('ar-EG'),
      avatar: u.avatarUrl || 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=100',
    })) || recentUsers;
  const displayRecentUsers = stats ? liveRecentUsers : recentUsers;
  const displayRevenueData = stats ? liveRevenueData : revenueData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">لوحة الإدارة</h1>
          <p className="text-muted-foreground text-sm mt-0.5">نظرة شاملة على المنصة</p>
        </div>
        <div className="flex items-center gap-2">
          {loading ? (
            <LoadingNote />
          ) : !stats ? (
            <DemoBadge />
          ) : (
            <Badge className="bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30">
              <Activity className="w-3 h-3 ml-1" />
              بيانات حقيقية من الخادم
            </Badge>
          )}
        </div>
      </div>

      {/* Platform Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, label: 'إجمالي المستخدمين', value: stats ? String(stats.totalUsers) : '847', change: stats ? `${stats.totalTrainees} متدرب` : '+62 هذا الشهر', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
          { icon: UserCheck, label: 'الاشتراكات النشطة', value: stats ? String(stats.subscriptions?.active ?? 0) : '682', change: stats ? `${stats.subscriptions?.pending ?? 0} قيد الانتظار` : '80% من الإجمالي', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
          { icon: DollarSign, label: 'إجمالي الإيرادات المؤكدة', value: stats ? (stats.revenue?.total ?? 0).toLocaleString('ar-EG') : '102,000', suffix: ' ر.س', change: stats ? `${stats.revenue?.confirmedPayments ?? 0} عملية مؤكدة` : '+15% نمو', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
          { icon: Globe, label: 'المدربين', value: stats ? String(stats.totalCoaches) : '12', change: stats ? `${stats.totalPackages} باقة مفعّلة` : '3 مدربين جدد', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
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
              نمو الإيرادات والعملاء
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={displayRevenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis yAxisId="revenue" orientation="right" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis yAxisId="clients" orientation="left" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Line yAxisId="revenue" type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} dot={{ fill: '#f97316', r: 4 }} name="الإيرادات (ر.س)" />
              <Line yAxisId="clients" type="monotone" dataKey="clients" stroke="#3b82f6" strokeWidth={2.5} dot={{ fill: '#3b82f6', r: 4 }} name="العملاء" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Package Distribution */}
        <div className="dashboard-section">
          <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-500" />
            توزيع الباقات
          </h3>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={packageData} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={70}>
                {packageData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} formatter={(value) => [`${value}%`, 'النسبة']} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-3">
            {packageData.map((pkg, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: pkg.color }} />
                  <span className="text-foreground font-medium">{pkg.name}</span>
                </div>
                <span className="font-bold text-foreground">{pkg.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Coaches Performance */}
        <div className="dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-orange-500" />
              أداء المدربين
            </h3>
            <Link href="/admin/coaches">
              <Button variant="ghost" size="sm" className="text-xs text-orange-500 h-7">عرض الكل</Button>
            </Link>
          </div>
          <div className="space-y-4">
            {coaches.map((coach, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-9 h-9 bg-orange-50 dark:bg-orange-500/20 rounded-xl flex items-center justify-center shrink-0 font-bold text-orange-500">
                  {coach.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground text-sm">{coach.name}</div>
                  <div className="text-xs text-muted-foreground">{coach.clients} عميل • ⭐ {coach.rating}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-foreground text-sm">{coach.revenue.toLocaleString('ar-SA')} ر.س</div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 text-xs mt-0.5">نشط</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Registrations */}
        <div className="dashboard-section">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-orange-500" />
              أحدث التسجيلات
            </h3>
            <Link href="/admin/clients">
              <Button variant="ghost" size="sm" className="text-xs text-orange-500 h-7">عرض الكل</Button>
            </Link>
          </div>
          <div className="space-y-4">
            {displayRecentUsers.map((user: any, i: number) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0">
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground text-sm">{user.name}</div>
                  <div className="text-xs text-muted-foreground">{user.joined}</div>
                </div>
                <div className="text-right shrink-0">
                  <Badge
                    className={cn(
                      'text-xs',
                      user.role === 'client'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                        : 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'
                    )}
                  >
                    {user.role === 'client' ? 'عميل' : 'مدرب'}
                  </Badge>
                  {user.package !== '-' && (
                    <div className="text-xs text-muted-foreground mt-0.5">{user.package}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Admin Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { href: '/admin/clients', icon: Users, label: 'إدارة العملاء', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
          { href: '/admin/coaches', icon: UserCheck, label: 'إدارة المدربين', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
          { href: '/admin/packages', icon: Package, label: 'إدارة الباقات', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
          { href: '/admin/payments', icon: DollarSign, label: 'المدفوعات', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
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
