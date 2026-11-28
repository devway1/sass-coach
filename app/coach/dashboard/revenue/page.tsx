'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';
import { CreditCard, TrendingUp, DollarSign } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const revenueData = [
  { month: 'يناير', revenue: 1495, clients: 5 },
  { month: 'فبراير', revenue: 2390, clients: 8 },
  { month: 'مارس', revenue: 3890, clients: 12 },
  { month: 'أبريل', revenue: 3490, clients: 10 },
  { month: 'مايو', revenue: 4890, clients: 15 },
  { month: 'يونيو', revenue: 5890, clients: 18 },
];

type PaymentRow = {
  id: string | number;
  date: string;
  amount: number;
  status: string; // 'completed' | 'pending' | raw API status
  method: string;
  packageName: string;
};

const fallbackPayouts: PaymentRow[] = [
  { id: 1, date: '2026-06-01', amount: 5200, status: 'completed', method: 'تحويل بنكي', packageName: '—' },
  { id: 2, date: '2026-05-01', amount: 4890, status: 'completed', method: 'تحويل بنكي', packageName: '—' },
  { id: 3, date: '2026-04-01', amount: 3490, status: 'completed', method: 'تحويل بنكي', packageName: '—' },
  { id: 4, date: '2026-06-15', amount: 2945, status: 'pending', method: 'تحويل بنكي', packageName: '—' },
];

export default function CoachRevenuePage() {
  const [payments, setPayments] = useState<PaymentRow[]>(fallbackPayouts);
  const [apiTotalRevenue, setApiTotalRevenue] = useState<number | null>(null);
  const [confirmedPayments, setConfirmedPayments] = useState(0);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/coach/revenue');
        if (!cancelled && data && Array.isArray(data.payments)) {
          setPayments(data.payments.map((p: any) => ({
            id: p.id,
            date: (p.createdAt || '').slice(0, 10),
            amount: p.amount ?? 0,
            status: p.status === 'CONFIRMED' ? 'completed' : p.status === 'PENDING' ? 'pending' : String(p.status || '').toLowerCase(),
            method: p.method || '—',
            packageName: p.subscription?.package?.name || '—',
          })));
          setApiTotalRevenue(data.totalRevenue ?? 0);
          setConfirmedPayments(data.confirmedPayments ?? 0);
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const totalRevenue = fromApi && apiTotalRevenue !== null
    ? apiTotalRevenue
    : 21854;
  const monthlyRevenue = 5890;
  const totalEarnings = fromApi
    ? payments.filter((p) => p.status === 'completed').reduce((s, p) => s + p.amount, 0)
    : 19409;
  const pendingAmount = fromApi
    ? payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0)
    : 2945;

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-orange-500" />
            الإيرادات والأرباح
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">تتبع إيراداتك والمدفوعات</p>
          <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">إجمالي الإيرادات</p>
            <p className="text-3xl font-black text-green-600 dark:text-green-400">{totalRevenue.toLocaleString('ar-EG')} ر.س</p>
            <p className="text-xs text-green-600 dark:text-green-400 mt-2">{fromApi ? 'مدفوعات مؤكدة فقط' : 'منذ البداية'}</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">{fromApi ? 'مدفوعات مؤكدة' : 'الإيرادات الشهرية'}</p>
            <p className="text-3xl font-black text-orange-600 dark:text-orange-400">{fromApi ? confirmedPayments : monthlyRevenue.toLocaleString('ar-EG')}{fromApi ? '' : ' ر.س'}</p>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">{fromApi ? 'عملية دفع مؤكدة' : 'يونيو 2026'}</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">إجمالي المدفوعات</p>
            <p className="text-3xl font-black text-blue-600 dark:text-blue-400">{totalEarnings.toLocaleString('ar-EG')} ر.س</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">تم استلامها</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">في انتظار التحويل</p>
            <p className="text-3xl font-black text-orange-600 dark:text-orange-400">{pendingAmount.toLocaleString('ar-EG')} ر.س</p>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">الدفعة القادمة</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend */}
          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">اتجاه الإيرادات</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                <Line type="monotone" dataKey="revenue" stroke="#f97316" name="الإيرادات (ر.س)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Clients & Revenue */}
          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">نسبة العملاء إلى الإيرادات</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                <Bar dataKey="clients" fill="#3b82f6" name="عدد العملاء" />
                <Bar dataKey="revenue" fill="#22c55e" name="الإيرادات (ر.س)" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Payouts */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-orange-500" />
              سجل المدفوعات
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الباقة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المبلغ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">طريقة الدفع</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((payout) => (
                  <tr key={payout.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-foreground">{payout.date}</td>
                    <td className="px-6 py-4 text-muted-foreground">{payout.packageName}</td>
                    <td className="px-6 py-4 font-bold text-green-600 dark:text-green-400">{payout.amount.toLocaleString('ar-EG')} ر.س</td>
                    <td className="px-6 py-4 text-muted-foreground">{payout.method}</td>
                    <td className="px-6 py-4">
                      <Badge
                        className={
                          payout.status === 'completed'
                            ? 'bg-green-500/20 text-green-700 dark:text-green-400'
                            : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'
                        }
                      >
                        {payout.status === 'completed' ? 'مؤكدة' : payout.status === 'pending' ? 'قيد الانتظار' : payout.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </CoachLayout>
  );
}
