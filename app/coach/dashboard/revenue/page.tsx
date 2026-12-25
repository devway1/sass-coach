'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, DollarSign, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatMonthLabel, formatShortDate, getPaymentMethodLabel } from '@/lib/utils';

type PaymentRow = {
  id: string;
  date: string;
  amount: number;
  status: string; // raw API status: PENDING | CONFIRMED | FAILED | REFUNDED
  method: string;
  packageName: string;
};

type MonthlyRevenue = { month: string; revenue: number; payments: number };

const statusMeta: Record<string, { label: string; className: string }> = {
  CONFIRMED: { label: 'مؤكدة', className: 'bg-green-500/20 text-green-700 dark:text-green-400' },
  PENDING: { label: 'قيد الانتظار', className: 'bg-orange-500/20 text-orange-700 dark:text-orange-400' },
  FAILED: { label: 'فاشلة', className: 'bg-red-500/20 text-red-700 dark:text-red-400' },
  REFUNDED: { label: 'مستردة', className: 'bg-secondary text-muted-foreground' },
};

export default function CoachRevenuePage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [totalRevenue, setTotalRevenue] = useState<number | null>(null);
  const [confirmedPayments, setConfirmedPayments] = useState<number | null>(null);
  const [monthlySeries, setMonthlySeries] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<any>('/coach/revenue');
      if (data && Array.isArray(data.payments)) {
        setPayments(data.payments.map((p: any) => ({
          id: p.id,
          date: formatShortDate(p.createdAt || ''),
          amount: p.amount ?? 0,
          status: String(p.status || ''),
          method: p.method || '—',
          packageName: p.subscription?.package?.name || '—',
        })));
        setTotalRevenue(data.totalRevenue ?? 0);
        setConfirmedPayments(data.confirmedPayments ?? 0);
        setMonthlySeries(
          Array.isArray(data.monthlySeries)
            ? data.monthlySeries.map((r: any) => ({
                month: formatMonthLabel(String(r.month ?? '')),
                revenue: Number(r.revenue) || 0,
                payments: Number(r.payments) || 0,
              }))
            : []
        );
      } else {
        setError('وصلت استجابة غير متوقعة من الخادم.');
      }
    } catch {
      setError('تعذر تحميل بيانات الإيرادات من الخادم. تحقق من الاتصال وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading && totalRevenue === null) {
    return (
      <CoachLayout>
        <DashboardPageSkeleton variant="home" />
      </CoachLayout>
    );
  }

  // Real sums computed from the payments the API actually returned.
  const pendingAmount = payments.filter((p) => p.status === 'PENDING').reduce((s, p) => s + p.amount, 0);

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <DollarSign className="w-6 h-6 text-orange-500" />
            الإيرادات والأرباح
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">تتبع إيراداتك والمدفوعات</p>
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

        {/* Stats — totals from GET /coach/revenue, pending sum from the returned list */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">إجمالي الإيرادات</p>
            <p className="text-3xl font-black text-green-600 dark:text-green-400">
              {totalRevenue !== null ? `${totalRevenue.toLocaleString('ar-EG-u-nu-latn', { maximumFractionDigits: 0 })} ج.م` : '—'}
            </p>
            <p className="text-xs text-green-600 dark:text-green-400 mt-2">مدفوعات مؤكدة فقط</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">مدفوعات مؤكدة</p>
            <p className="text-3xl font-black text-orange-600 dark:text-orange-400">{confirmedPayments !== null ? confirmedPayments : '—'}</p>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">عملية دفع مؤكدة</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">قيد الانتظار</p>
            <p className="text-3xl font-black text-blue-600 dark:text-blue-400">{pendingAmount.toLocaleString('ar-EG-u-nu-latn', { maximumFractionDigits: 0 })} ج.م</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">مجموع المدفوعات المعلّقة في السجل</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-muted-foreground text-xs mb-2">سجلات المدفوعات</p>
            <p className="text-3xl font-black text-orange-600 dark:text-orange-400">{payments.length}</p>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">أحدث المدفوعات من عملائك</p>
          </div>
        </div>

        {/* Charts — real monthly series from GET /coach/revenue */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">اتجاه الإيرادات</h3>
            {monthlySeries.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                  <Line type="monotone" dataKey="revenue" stroke="#f97316" name="الإيرادات (ج.م)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                {loading ? 'جاري تحميل البيانات الشهرية...' : 'لا توجد بيانات إيرادات شهرية بعد'}
              </div>
            )}
          </Card>

          <Card className="p-6 border border-border rounded-2xl">
            <h3 className="font-bold text-foreground mb-4">عدد المدفوعات شهريًا</h3>
            {monthlySeries.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px', color: 'hsl(var(--card-foreground))' }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }} />
                  <Bar dataKey="payments" fill="#22c55e" name="عدد المدفوعات" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                {loading ? 'جاري تحميل البيانات الشهرية...' : 'لا توجد بيانات مدفوعات شهرية بعد'}
              </div>
            )}
          </Card>
        </div>

        {/* Payments log */}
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
                {payments.map((payment) => {
                  const meta = statusMeta[payment.status] || { label: payment.status, className: 'bg-secondary text-muted-foreground' };
                  return (
                    <tr key={payment.id} className="hover:bg-secondary/20 transition-colors">
                      <td className="px-6 py-4 font-medium text-foreground">{payment.date}</td>
                      <td className="px-6 py-4 text-muted-foreground">{payment.packageName}</td>
                      <td className="px-6 py-4 font-bold text-green-600 dark:text-green-400">{payment.amount.toLocaleString('ar-EG-u-nu-latn')} ج.م</td>
                      <td className="px-6 py-4 text-muted-foreground">{getPaymentMethodLabel(payment.method)}</td>
                      <td className="px-6 py-4">
                        <Badge className={meta.className}>{meta.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
                {!loading && payments.length === 0 && !error && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-muted-foreground">
                      لا توجد مدفوعات مسجلة بعد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </CoachLayout>
  );
}
