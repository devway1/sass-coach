'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Search, Download, CheckCircle2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REFUNDED';

type PaymentRow = {
  id: string;
  client: string;
  email: string;
  package: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string;
  date: string;
  transactionId: string;
};

const fallbackPayments: PaymentRow[] = [
  { id: 'PAY001', client: 'أحمد محمد', email: '', package: 'الباقة الاحترافية', amount: 499, currency: 'ر.س', status: 'CONFIRMED', method: 'بطاقة ائتمان', date: '2026-06-04', transactionId: 'TXN-20260604-001' },
  { id: 'PAY002', client: 'سارة خالد', email: '', package: 'الباقة الأساسية', amount: 299, currency: 'ر.س', status: 'CONFIRMED', method: 'بطاقة ائتمان', date: '2026-06-04', transactionId: 'TXN-20260604-002' },
  { id: 'PAY003', client: 'محمود سالم', email: '', package: 'الباقة الفاخرة', amount: 799, currency: 'ر.س', status: 'CONFIRMED', method: 'تحويل بنكي', date: '2026-06-03', transactionId: 'TXN-20260603-001' },
  { id: 'PAY004', client: 'ليلى عمر', email: '', package: 'الباقة الاحترافية', amount: 499, currency: 'ر.س', status: 'PENDING', method: 'بطاقة ائتمان', date: '2026-06-02', transactionId: 'TXN-20260602-003' },
  { id: 'PAY005', client: 'عمر حسن', email: '', package: 'الباقة الأساسية', amount: 299, currency: 'ر.س', status: 'FAILED', method: 'بطاقة ائتمان', date: '2026-06-01', transactionId: 'TXN-20260601-004' },
];

const STATUS_META: Record<PaymentStatus, { label: string; className: string }> = {
  CONFIRMED: { label: 'مؤكد', className: 'bg-green-500/20 text-green-700 dark:text-green-400 border-green-200' },
  PENDING: { label: 'قيد الانتظار', className: 'bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-200' },
  FAILED: { label: 'فشل', className: 'bg-red-500/20 text-red-700 dark:text-red-400 border-red-200' },
  REFUNDED: { label: 'مسترد', className: 'bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-200' },
};

function normalizeStatus(s: string): PaymentStatus {
  const v = (s || '').toUpperCase();
  // Legacy display values from the old static data
  if (v === 'COMPLETED') return 'CONFIRMED';
  if (v === 'PENDING' || v === 'CONFIRMED' || v === 'FAILED' || v === 'REFUNDED') return v;
  return 'PENDING';
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>(fallbackPayments);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [confirmTarget, setConfirmTarget] = useState<PaymentRow | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/payments?limit=100');
        const items = data?.items || (Array.isArray(data) ? data : []);
        if (!cancelled && items.length > 0) {
          setPayments(items.map((p: any) => ({
            id: p.id,
            client: p.trainee?.fullName || p.user?.fullName || p.trainee?.name || '—',
            email: p.trainee?.email || p.user?.email || '',
            package: p.subscription?.package?.name || p.package?.name || '—',
            amount: Number(p.amount) || 0,
            currency: p.currency || 'ر.س',
            status: normalizeStatus(p.status),
            method: p.paymentMethod || p.method || '—',
            date: (p.createdAt || '').slice(0, 10),
            transactionId: p.providerRef || p.id,
          })));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleConfirmPayment = async () => {
    if (!confirmTarget) return;
    setConfirming(true);
    if (fromApi) {
      try {
        await api.post(`/payments/${confirmTarget.id}/confirm`, {});
        toast.success('تم تأكيد الدفع وتفعيل الاشتراك');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر تأكيد الدفع');
        setConfirming(false);
        setConfirmTarget(null);
        return;
      }
    }
    setPayments((prev) => prev.map((p) => (p.id === confirmTarget.id ? { ...p, status: 'CONFIRMED' as PaymentStatus } : p)));
    setConfirming(false);
    setConfirmTarget(null);
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch =
      payment.client.includes(searchQuery) ||
      payment.email.includes(searchQuery) ||
      payment.id.includes(searchQuery) ||
      payment.transactionId.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || payment.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  // Revenue counts CONFIRMED payments only — never pending ones.
  const totalRevenue = payments
    .filter(p => p.status === 'CONFIRMED')
    .reduce((sum, p) => sum + p.amount, 0);
  const confirmedCount = payments.filter(p => p.status === 'CONFIRMED').length;
  const pendingPayments = payments.filter(p => p.status === 'PENDING');
  const pendingAmount = pendingPayments.reduce((sum, p) => sum + p.amount, 0);
  const failedCount = payments.filter(p => p.status === 'FAILED').length;
  const mainCurrency = payments[0]?.currency || 'ر.س';

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-orange-500" />
              إدارة المدفوعات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد المعاملات: {payments.length}</p>
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors">
            <Download className="w-4 h-4" />
            تحميل التقرير
          </button>
        </div>

        {/* Stats — revenue from confirmed payments only */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الإيرادات (المؤكدة فقط)</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{totalRevenue.toLocaleString('ar-EG')} {mainCurrency}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">المعاملات المؤكدة</p>
            <p className="text-2xl font-black text-foreground">{confirmedCount}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">قيد الانتظار</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{pendingPayments.length}</p>
            <p className="text-xs text-muted-foreground mt-1">بمبلغ {pendingAmount.toLocaleString('ar-EG')} {mainCurrency}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">فشلت</p>
            <p className="text-2xl font-black text-red-600 dark:text-red-400">{failedCount}</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن معاملة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 rounded-xl border border-border bg-card text-foreground cursor-pointer"
          >
            <option value="all">جميع الحالات</option>
            <option value="PENDING">قيد الانتظار</option>
            <option value="CONFIRMED">مؤكد</option>
            <option value="FAILED">فشل</option>
          </select>
        </div>

        {/* Payments Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">رقم المعاملة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">العميل</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الباقة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المبلغ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الطريقة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{payment.transactionId}</td>
                    <td className="px-6 py-4 font-medium text-foreground">{payment.client}</td>
                    <td className="px-6 py-4 text-muted-foreground">{payment.package}</td>
                    <td className="px-6 py-4 font-bold text-foreground">{payment.amount} {payment.currency}</td>
                    <td className="px-6 py-4 text-muted-foreground text-sm">{payment.method}</td>
                    <td className="px-6 py-4 text-muted-foreground">{payment.date}</td>
                    <td className="px-6 py-4">
                      <Badge className={STATUS_META[payment.status].className}>
                        {STATUS_META[payment.status].label}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {payment.status === 'PENDING' ? (
                        <Button
                          size="sm"
                          onClick={() => setConfirmTarget(payment)}
                          className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                        >
                          <CheckCircle2 className="w-4 h-4 ml-1" />
                          تأكيد الدفع
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Confirm payment dialog */}
      <AlertDialog open={!!confirmTarget} onOpenChange={(o) => { if (!o) setConfirmTarget(null); }}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الدفع</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تأكيد دفع {confirmTarget?.client || ''} بمبلغ {confirmTarget?.amount} {confirmTarget?.currency}؟
              سيتم تفعيل اشتراك العميل فور التأكيد ولا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg" disabled={confirming}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleConfirmPayment(); }}
              disabled={confirming}
              className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
            >
              {confirming ? 'جاري التأكيد...' : 'تأكيد الدفع'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
