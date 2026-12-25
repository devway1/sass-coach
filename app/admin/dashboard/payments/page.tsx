'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Search, Download, CheckCircle2, XCircle, ImageIcon } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { getPaymentMethodLabel, formatShortDate, currencyLabel } from '@/lib/utils';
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
  coach: string;
  proofImageUrl: string;
  rejectionReason: string;
  amount: number;
  discountAmount: number;
  couponCode: string;
  packagePrice: number | null;
  currency: string;
  status: PaymentStatus;
  method: string;
  date: string;
  transactionId: string;
};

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
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [confirmTarget, setConfirmTarget] = useState<PaymentRow | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<PaymentRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/payments?limit=100');
        const items = data?.items || (Array.isArray(data) ? data : []);
        if (!cancelled) {
          setPayments(items.map((p: any) => ({
            id: p.id,
            client: p.trainee?.fullName || '—',
            email: p.trainee?.email || '',
            package: p.subscription?.package?.name || '—',
            coach: p.subscription?.coach?.fullName || '—',
            proofImageUrl: p.proofImageUrl || '',
            rejectionReason: p.rejectionReason || '',
            amount: Number(p.amount) || 0,
            discountAmount: Number(p.discountAmount) || 0,
            couponCode: p.coupon?.code || '',
            packagePrice: p.subscription?.package?.price != null ? Number(p.subscription.package.price) : null,
            currency: currencyLabel(p.currency),
            status: normalizeStatus(p.status),
            method: getPaymentMethodLabel(p.method || ''),
            date: formatShortDate(p.createdAt || ''),
            transactionId: p.providerRef || p.id,
          })));
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleConfirmPayment = async () => {
    if (!confirmTarget) return;
    setConfirming(true);
    try {
      await api.post(`/payments/${confirmTarget.id}/confirm`, {});
      toast.success('تم تأكيد الدفع وتفعيل الاشتراك');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تأكيد الدفع');
      setConfirming(false);
      setConfirmTarget(null);
      return;
    }
    setPayments((prev) => prev.map((p) => (p.id === confirmTarget.id ? { ...p, status: 'CONFIRMED' as PaymentStatus } : p)));
    setConfirming(false);
    setConfirmTarget(null);
  };

  /** Reject with a mandatory reason — the trainee sees it and can re-upload
   *  a corrected proof or switch plans (subscription stays PENDING). */
  const handleRejectPayment = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (reason.length < 2) { toast.error('اكتب سبب الرفض أولاً — سيصل للمتدرب كما هو'); return; }
    setRejecting(true);
    try {
      await api.post(`/payments/${rejectTarget.id}/reject`, { reason });
      toast.success('تم رفض الدفع وإبلاغ المتدرب بالسبب');
      setPayments((prev) => prev.map((p) => (p.id === rejectTarget.id ? { ...p, status: 'FAILED' as PaymentStatus, rejectionReason: reason } : p)));
      setRejectTarget(null);
      setRejectReason('');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر رفض الدفع');
    } finally {
      setRejecting(false);
    }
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
  const mainCurrency = payments[0]?.currency || 'ج.م';

  /** «تحميل التقرير» — exports the CURRENTLY FILTERED payments as a CSV the
   *  owner can open in Excel/Sheets (UTF-8 BOM so Arabic renders correctly). */
  const exportCsv = () => {
    if (filteredPayments.length === 0) {
      toast.error('لا توجد معاملات مطابقة للتصدير');
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['المعرف', 'العميل', 'البريد الإلكتروني', 'الباقة', 'المدرب المختار', 'المبلغ', 'العملة', 'كود الخصم', 'قيمة الخصم', 'الحالة', 'طريقة الدفع', 'التاريخ', 'سبب الرفض'];
    const lines = filteredPayments.map((p) => [
      p.id, p.client, p.email, p.package, p.coach, p.amount, p.currency, p.couponCode || '', p.discountAmount || '',
      STATUS_META[p.status]?.label || p.status, getPaymentMethodLabel(p.method), p.date, p.rejectionReason || '',
    ].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [header.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`تم تصدير ${filteredPayments.length} معاملة`);
  };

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
            {loading && <div className="mt-2"><LoadingNote /></div>}
          </div>
          <button onClick={exportCsv} className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors">
            <Download className="w-4 h-4" />
            تحميل التقرير
          </button>
        </div>

        {loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            تعذر تحميل المدفوعات من الخادم — تحقق من الاتصال وحاول مجدداً.
          </div>
        )}

        {/* Stats — revenue from confirmed payments only */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الإيرادات (المؤكدة فقط)</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{totalRevenue.toLocaleString('ar-EG-u-nu-latn')} {mainCurrency}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">المعاملات المؤكدة</p>
            <p className="text-2xl font-black text-foreground">{confirmedCount}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">قيد الانتظار</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{pendingPayments.length}</p>
            <p className="text-xs text-muted-foreground mt-1">بمبلغ {pendingAmount.toLocaleString('ar-EG-u-nu-latn')} {mainCurrency}</p>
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
              aria-label="ابحث عن معاملة"
              placeholder="ابحث عن معاملة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
            />
          </div>
          <select
            aria-label="تصفية المدفوعات حسب الحالة"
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
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المدرب المختار</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المبلغ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الطريقة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الإثبات</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPayments.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-6 py-10 text-center text-muted-foreground">
                      {loading ? 'جاري تحميل البيانات...' : loadError ? 'تعذر تحميل البيانات من الخادم' : 'لا توجد معاملات لعرضها'}
                    </td>
                  </tr>
                )}
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{payment.transactionId}</td>
                    <td className="px-6 py-4 font-medium text-foreground">{payment.client}</td>
                    <td className="px-6 py-4 text-muted-foreground">{payment.package}</td>
                    <td className="px-6 py-4 text-muted-foreground">{payment.coach}</td>
                    <td className="px-6 py-4 font-bold text-foreground">
                      {payment.amount} {payment.currency}
                      {payment.discountAmount > 0 && (
                        <span className="block text-[11px] font-semibold text-green-600 dark:text-green-400 mt-0.5">
                          كوبون {payment.couponCode} — خصم {payment.discountAmount} {payment.currency}
                          {payment.packagePrice != null ? ` من سعر الباقة ${payment.packagePrice} ${payment.currency}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground text-sm">{payment.method}</td>
                    <td className="px-6 py-4">
                      {payment.proofImageUrl ? (
                        <a href={payment.proofImageUrl} target="_blank" rel="noreferrer" title="فتح إثبات التحويل بحجم كامل">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={payment.proofImageUrl} alt="إثبات التحويل" className="w-11 h-11 rounded-lg object-cover border border-border hover:ring-2 hover:ring-orange-500/50" />
                        </a>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground"><ImageIcon className="w-3.5 h-3.5" /> لا يوجد</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{payment.date}</td>
                    <td className="px-6 py-4">
                      <Badge className={STATUS_META[payment.status].className}>
                        {STATUS_META[payment.status].label}
                      </Badge>
                      {payment.status === 'FAILED' && payment.rejectionReason && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 max-w-[160px]">سبب الرفض: {payment.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {payment.status === 'PENDING' ? (
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => setConfirmTarget(payment)}
                            className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                          >
                            <CheckCircle2 className="w-4 h-4 ml-1" />
                            تأكيد
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setRejectTarget(payment); setRejectReason(''); }}
                            className="rounded-lg text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-500/40 dark:hover:bg-red-500/10"
                          >
                            <XCircle className="w-4 h-4 ml-1" />
                            رفض
                          </Button>
                        </div>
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
              {confirmTarget && confirmTarget.discountAmount > 0
                ? ` المبلغ أقل من سعر الباقة لأن العميل طبّق كود الخصم ${confirmTarget.couponCode} بخصم ${confirmTarget.discountAmount} ${confirmTarget.currency}.`
                : ''}
              {' '}سيتم تفعيل اشتراك العميل فور التأكيد ولا يمكن التراجع عن هذا الإجراء.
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

      {/* Reject payment dialog — reason is mandatory and reaches the trainee */}
      <AlertDialog open={!!rejectTarget} onOpenChange={(o) => { if (!o) setRejectTarget(null); }}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>رفض الدفع</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم رفض دفع {rejectTarget?.client || ''} ({rejectTarget?.amount} {rejectTarget?.currency}) وإبلاغ المتدرب بالسبب.
              يبقى اشتراكه «قيد الانتظار» ليتمكن من إعادة رفع إثبات صحيح أو تغيير الخطة.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {rejectTarget?.proofImageUrl && (
            <a href={rejectTarget.proofImageUrl} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={rejectTarget.proofImageUrl} alt="إثبات التحويل" className="w-full max-h-56 object-contain rounded-xl border border-border bg-secondary/30" />
            </a>
          )}
          <div className="space-y-2">
            <Label className="font-semibold">سبب الرفض *</Label>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="مثال: الإيصال غير واضح، أو المبلغ المحوّل أقل من قيمة الخطة…"
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg" disabled={rejecting}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleRejectPayment(); }}
              disabled={rejecting}
              className="bg-red-500 hover:bg-red-600 text-white rounded-lg"
            >
              {rejecting ? 'جاري الرفض...' : 'رفض الدفع'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
