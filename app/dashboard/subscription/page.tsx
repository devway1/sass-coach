'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, formatShortDate, getPaymentMethodLabel } from '@/lib/utils';
import { CreditCard, AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  ACTIVE: {
    label: 'نشط',
    className: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30',
  },
  PENDING: {
    label: 'قيد التفعيل — بانتظار تأكيد الدفع',
    className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30',
  },
  CANCELLED: {
    label: 'ملغي',
    className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30',
  },
  EXPIRED: {
    label: 'منتهي',
    className: 'bg-secondary text-muted-foreground border-border',
  },
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: 'قيد الانتظار',
  CONFIRMED: 'مؤكدة',
  FAILED: 'فاشلة',
  REFUNDED: 'مستردة',
};

function SubscriptionCard({
  sub,
  onCancel,
  cancelling,
  confirming,
  onConfirmChange,
}: {
  sub: any;
  onCancel: (id: string) => void;
  cancelling: boolean;
  confirming: boolean;
  onConfirmChange: (v: boolean) => void;
}) {
  const status = STATUS_LABEL[sub.status] || { label: sub.status, className: 'bg-secondary text-muted-foreground border-border' };
  const payment = Array.isArray(sub.payments) ? sub.payments[0] : null;
  const canCancel = sub.status === 'ACTIVE' || sub.status === 'PENDING';
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5 text-orange-500" />
          </div>
          <div>
            <h3 className="font-bold text-foreground text-lg">{sub.package?.name || 'باقة'}</h3>
            <p className="text-sm text-muted-foreground">
              {sub.package?.price != null ? `${sub.package.price} ر.س / شهر` : ''}
              {sub.createdAt ? ` · منذ ${formatShortDate(sub.createdAt)}` : ''}
            </p>
          </div>
        </div>
        <Badge className={cn('font-semibold', status.className)}>{status.label}</Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 text-sm">
        <div>
          <p className="text-muted-foreground text-xs mb-1">تاريخ البدء</p>
          <p className="font-semibold text-foreground">{formatShortDate(sub.startDate)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs mb-1">تاريخ الانتهاء</p>
          <p className="font-semibold text-foreground">{formatShortDate(sub.endDate)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs mb-1">الدفعة</p>
          <p className="font-semibold text-foreground">
            {payment ? `${payment.amount} ر.س — ${PAYMENT_STATUS_LABEL[payment.status] || payment.status}` : '—'}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs mb-1">طريقة الدفع</p>
          <p className="font-semibold text-foreground">{payment ? getPaymentMethodLabel(payment.method) : '—'}</p>
        </div>
      </div>

      {sub.status === 'PENDING' && (
        <p className="mt-4 text-sm bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-700 dark:text-amber-400 rounded-xl px-4 py-3">
          اشتراكك بانتظار تأكيد الدفع من الإدارة — سيتم تفعيله فور تأكيد الدفعة، وستظهر باقتك في لوحتك مباشرة.
        </p>
      )}

      {canCancel && (
        <div className="mt-5 flex justify-end">
          {confirming ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-red-600 dark:text-red-400">تأكيد إلغاء الاشتراك؟</span>
              <Button
                size="sm"
                disabled={cancelling}
                onClick={() => onCancel(sub.id)}
                className="rounded-xl bg-red-500 hover:bg-red-600 text-white"
              >
                {cancelling ? 'جارٍ الإلغاء...' : 'نعم، إلغاء'}
              </Button>
              <Button size="sm" variant="outline" className="rounded-xl" onClick={() => onConfirmChange(false)}>
                تراجع
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10"
              onClick={() => onConfirmChange(true)}
            >
              إلغاء الاشتراك
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default function SubscriptionPage() {
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const data = await api.get<any>('/subscriptions');
      setSubs(Array.isArray(data) ? data : data?.items || []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => { if (!cancelled) await load(); })();
    return () => { cancelled = true; };
  }, [load, reloadKey]);

  const cancel = async (id: string) => {
    setCancellingId(id);
    try {
      await api.post(`/subscriptions/${id}/cancel`);
      toast.success('تم إلغاء الاشتراك');
      setConfirmingId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'تعذر إلغاء الاشتراك، حاول مجدداً');
    } finally {
      setCancellingId(null);
    }
  };

  const hasActive = subs.some((s) => s.status === 'ACTIVE');
  const hasPending = subs.some((s) => s.status === 'PENDING');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-foreground">اشتراكي</h1>
            <p className="text-muted-foreground text-sm mt-0.5">باقاتك وحالة الدفع — الاشتراك يُفعَّل بعد تأكيد الدفع من الإدارة</p>
          </div>
          {!loading && !hasActive && (
            <Link href="/pricing">
              <Button className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold">
                {hasPending ? 'تصفح الباقات' : 'اشترك الآن'}
              </Button>
            </Link>
          )}
        </div>

        {loading && <LoadingNote />}

        {!loading && failed && (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <AlertCircle className="w-6 h-6 text-destructive" />
            <p className="text-sm text-muted-foreground">تعذر تحميل البيانات من الخادم</p>
            <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs" onClick={() => setReloadKey((k) => k + 1)}>
              إعادة المحاولة
            </Button>
          </div>
        )}

        {!loading && !failed && subs.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <CreditCard className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-bold text-foreground text-lg mb-1">لا يوجد اشتراك بعد</h3>
            <p className="text-muted-foreground text-sm mb-5">
              اختر الباقة المناسبة لهدفك وسيتم إنشاء اشتراكك مباشرة — والدفع يُؤكَّد يدوياً من الإدارة.
            </p>
            <Link href="/pricing">
              <Button className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold">تصفح الباقات</Button>
            </Link>
          </div>
        )}

        {!loading && !failed && subs.length > 0 && (
          <div className="space-y-4">
            {subs.map((sub) => (
              <SubscriptionCard
                key={sub.id}
                sub={sub}
                onCancel={cancel}
                cancelling={cancellingId === sub.id}
                confirming={confirmingId === sub.id}
                onConfirmChange={(v) => setConfirmingId(v ? sub.id : null)}
              />
            ))}
          </div>
        )}

        {!loading && !failed && subs.length > 0 && !hasActive && !hasPending && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-5 py-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">
              لا يوجد لديك اشتراك نشط حالياً — اشترك في باقة ليبدأ مدربك بتصميم خطتك.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
