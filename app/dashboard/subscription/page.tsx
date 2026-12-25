'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError, uploadPaymentProof } from '@/lib/api';
import { ErrorBanner } from '@/components/dashboard/api-feedback';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { FIELD_LABELS } from '@/components/dashboard/trainee-data-form';
import { CancelSubscriptionDialog, cancelledByLabel } from '@/components/dashboard/cancel-subscription-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, formatShortDate, getPaymentMethodLabel, currencyLabel } from '@/lib/utils';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  CreditCard, AlertCircle, CheckCircle2, Clock, XCircle, Upload, UserCheck,
  Eye, HandHeart, Wallet, RefreshCw, Lock, Copy, Check, Star, ChevronDown,
  Ticket, MessageCircle, X,
} from 'lucide-react';
import { toast } from 'sonner';

const WEEKLY_MARKER = 'weeklyFollowUp';
const displayFeatures = (pkg: any): string[] =>
  (Array.isArray(pkg?.features) ? pkg.features : []).filter((f: string) => f !== WEEKLY_MARKER);

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'نشط', className: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30' },
  PENDING: { label: 'قيد التفعيل — بانتظار تأكيد الدفع', className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30' },
  CANCELLED: { label: 'ملغي', className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30' },
  EXPIRED: { label: 'منتهي', className: 'bg-secondary text-muted-foreground border-border' },
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: 'قيد الانتظار', CONFIRMED: 'مؤكدة', FAILED: 'مرفوضة', REFUNDED: 'مستردة',
};

function latestPayment(sub: any) {
  const pays = Array.isArray(sub?.payments) ? [...sub.payments] : [];
  pays.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return pays[0] || null;
}

/** Money without trailing-zero noise: 269.10 → "269.1", 299 → "299". */
const fmtMoney = (n: number) => String(parseFloat(Number(n || 0).toFixed(2)));

/** WhatsApp deep link from the owner-set setting (full URL or a raw number). */
function whatsappLink(raw: unknown): string | null {
  const v = typeof raw === 'string' ? raw.trim() : '';
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  let digits = v.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) digits = `20${digits.slice(1)}`; // Egyptian local → international
  return `https://wa.me/${digits}`;
}

const COUPON_REASON_AR: Record<string, string> = {
  INVALID_CODE: 'كود الخصم غير صحيح',
  EXPIRED: 'كود الخصم منتهي الصلاحية',
  MAX_USES_REACHED: 'كود الخصم وصل للحد الأقصى للاستخدام',
  MIN_AMOUNT_NOT_REACHED: 'كود الخصم لا ينطبق على قيمة هذه الباقة',
  NOT_APPLICABLE: 'كود الخصم لا ينطبق على هذه الباقة',
};

/** 3-step progress: ١ اختيار الباقة والمدرب ← ٢ الدفع ← ٣ رفع الإثبات والتفعيل */
function StepsIndicator({ current }: { current: 1 | 2 | 3 }) {
  const steps = ['اختيار الباقة والمدرب', 'الدفع', 'رفع الإثبات والتفعيل'];
  return (
    <ol className="flex items-center gap-1 sm:gap-2" aria-label="خطوات الاشتراك">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-1 sm:gap-2 flex-1 last:flex-none min-w-0">
            <span className={cn(
              'w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 border',
              done ? 'bg-green-500 border-green-500 text-white'
                : active ? 'bg-orange-500 border-orange-500 text-white'
                : 'bg-secondary border-border text-muted-foreground'
            )}>
              {done ? <Check className="w-4 h-4" /> : n}
            </span>
            <span className={cn('text-[11px] sm:text-xs font-bold truncate', active ? 'text-foreground' : 'text-muted-foreground')}>
              {label}
            </span>
            {n < 3 && <span className={cn('h-px flex-1 min-w-2', done ? 'bg-green-500' : 'bg-border')} />}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Shared selection cards (fixes round item 4): the SAME rich package cards
 * and coach cards are used in the fresh-subscribe wizard AND in the
 * pending/switch view — no more plain name dropdowns in the switch view,
 * and coach choice is mandatory in both flows.
 */
function PackageSelectCard({ pkg, selected, onSelect }: { pkg: any; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(pkg.id)}
      className={cn('text-right rounded-2xl border p-5 space-y-3 transition-all w-full', selected ? 'border-orange-500 bg-orange-500/5 ring-1 ring-orange-500' : 'border-border bg-card hover:border-orange-300')}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-black text-foreground">{pkg.name}</h3>
        {pkg.isPopular && <Badge className="bg-orange-500 text-white">الأكثر شيوعاً</Badge>}
      </div>
      <p className="text-2xl font-black text-foreground">{pkg.price} <span className="text-sm font-semibold text-muted-foreground">{currencyLabel(pkg.currency)} / {pkg.durationMonths} شهر</span></p>
      {pkg.description && <p className="text-xs text-muted-foreground leading-relaxed">{pkg.description}</p>}
      <ul className="space-y-1.5">
        {displayFeatures(pkg).map((f: string) => (
          <li key={f} className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" /> {f}
          </li>
        ))}
      </ul>
    </button>
  );
}

function CoachSelectCard({ coach, selected, onSelect }: { coach: any; selected: boolean; onSelect: (id: string) => void }) {
  const cp = coach.coachProfile || {};
  const specs: string[] = Array.isArray(cp.specializations) ? cp.specializations : [];
  const accepting = cp.isAcceptingClients !== false;
  return (
    <div className={cn('rounded-2xl border p-4 space-y-3 bg-card transition-all', selected ? 'border-orange-500 ring-1 ring-orange-500' : 'border-border', !accepting && 'opacity-60')}>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl overflow-hidden bg-orange-500/[0.15] flex items-center justify-center shrink-0">
          {coach.avatarUrl ? <img src={coach.avatarUrl} alt={coach.fullName} className="w-full h-full object-cover" /> : <span className="font-black text-orange-500">{(coach.fullName || '؟').charAt(0)}</span>}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-foreground truncate">{coach.fullName}</p>
          <p className="text-xs text-muted-foreground">خبرة {cp.experienceYears || 0} سنوات{specs.length ? ` · ${specs.slice(0, 2).join('، ')}` : ''}</p>
          {Number(cp.rating) > 0 && (
            <p className="text-xs font-bold text-amber-500 flex items-center gap-1 mt-0.5">
              <Star className="w-3.5 h-3.5 fill-amber-500" />
              {fmtMoney(Number(cp.rating))}
            </p>
          )}
        </div>
      </div>
      {!accepting && <p className="text-xs text-red-500 font-semibold">لا يستقبل عملاء جدد حالياً</p>}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={!accepting}
          onClick={() => onSelect(coach.id)}
          className={cn('rounded-lg flex-1 font-bold', selected ? 'bg-green-500 hover:bg-green-600 text-white' : 'bg-orange-600 hover:bg-orange-700 text-white')}
        >
          <UserCheck className="w-4 h-4 ml-1" />
          {selected ? 'تم الاختيار' : 'اختيار'}
        </Button>
        <Link href={`/dashboard/coaches/${coach.id}`}>
          <Button size="sm" variant="outline" className="rounded-lg">
            <Eye className="w-4 h-4 ml-1" />
            عرض تفاصيل
          </Button>
        </Link>
      </div>
    </div>
  );
}

function SubscriptionPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [subs, setSubs] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [completeness, setCompleteness] = useState<any>(null);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [payNumbers, setPayNumbers] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // subscribe wizard state
  const [selectedPackage, setSelectedPackage] = useState<string>('');
  const [selectedCoach, setSelectedCoach] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [pledging, setPledging] = useState(false);

  // pending payment state
  const [method, setMethod] = useState<'VODAFONE_CASH' | 'INSTAPAY'>('VODAFONE_CASH');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const proofRef = useRef<HTMLInputElement | null>(null);

  // switch state (inside pending card)
  const [switchPkg, setSwitchPkg] = useState<string>('');
  const [switchCoach, setSwitchCoach] = useState<string>('');
  const [switching, setSwitching] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // coupon state (edits round 2026-12-25 item 2): wizard validates against
  // the chosen package price and passes the code at subscribe time; the
  // pending view applies/clears it on the existing payment via the API.
  const [wizCouponInput, setWizCouponInput] = useState('');
  const [wizCoupon, setWizCoupon] = useState<{ code: string; discount: number; total: number } | null>(null);
  const [wizCouponBusy, setWizCouponBusy] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [proofPreview, setProofPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!proofFile) { setProofPreview(null); return; }
    const url = URL.createObjectURL(proofFile);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [subsData, pkgs, coachList, comp, pub] = await Promise.all([
        api.get<any>('/subscriptions'),
        api.get<any[]>('/packages', { auth: false }).catch(() => null),
        api.get<any[]>('/coaches', { auth: false }).catch(() => null),
        api.get<any>('/trainees/me/completeness').catch(() => null),
        api.get<any>('/settings/public', { auth: false }).catch(() => ({})),
      ]);
      setSubs(Array.isArray(subsData) ? subsData : subsData?.items || []);
      // null = the fetch failed (vs. a genuinely empty list) — the UI must
      // not claim «لا توجد باقات» when the server is simply unreachable.
      setPackages(Array.isArray(pkgs) ? pkgs : []);
      setCoaches(Array.isArray(coachList) ? coachList : []);
      setCatalogFailed(pkgs === null || coachList === null);
      setCompleteness(comp);
      setPayNumbers(pub || {});
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, reloadKey]);

  // Preselect from the public site (?package=slug) or coach page (?coach=id)
  useEffect(() => {
    const slug = searchParams.get('package');
    if (slug && packages.length) {
      const pkg = packages.find((p) => p.slug === slug);
      if (pkg) setSelectedPackage(pkg.id);
    }
    const coachParam = searchParams.get('coach');
    if (coachParam) setSelectedCoach(coachParam);
  }, [searchParams, packages]);

  const activeSub = subs.find((s) => s.status === 'ACTIVE');
  const pendingSub = subs.find((s) => s.status === 'PENDING');
  const history = subs.filter((s) => s.status === 'CANCELLED' || s.status === 'EXPIRED');

  useEffect(() => {
    if (pendingSub) {
      setSwitchPkg(pendingSub.packageId || pendingSub.package?.id || '');
      setSwitchCoach(pendingSub.coachId || '');
      const pay = latestPayment(pendingSub);
      if (pay?.method === 'INSTAPAY' || pay?.method === 'VODAFONE_CASH') setMethod(pay.method);
    }
  }, [pendingSub?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const gateBlocked = completeness && !completeness.essentialsComplete;
  const needsPledge = completeness && completeness.essentialsComplete && !completeness.isComplete && !completeness.pledged;
  const gatePassed = completeness && completeness.essentialsComplete && (completeness.isComplete || completeness.pledged);

  const doPledge = async () => {
    setPledging(true);
    try {
      const updated = await api.patch<any>('/trainees/me/pledge', {});
      setCompleteness((c: any) => ({ ...c, ...updated }));
      toast.success('تم تسجيل تعهدك — تقدر تكمل الاشتراك دلوقتي');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تسجيل التعهد');
    } finally {
      setPledging(false);
    }
  };

  const doSubscribe = async () => {
    if (!selectedPackage) { toast.error('اختر الباقة أولاً'); return; }
    if (!selectedCoach) { toast.error('اختيار المدرب إلزامي — اختر مدربك أولاً'); return; }
    setSubscribing(true);
    try {
      await api.post('/subscriptions', {
        packageId: selectedPackage,
        coachId: selectedCoach,
        method,
        ...(wizCoupon ? { couponCode: wizCoupon.code } : {}),
      });
      setConfirmOpen(false);
      setWizCoupon(null);
      setWizCouponInput('');
      toast.success('تم إنشاء اشتراكك — أكمل خطوة الدفع بالأسفل');
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء الاشتراك');
    } finally {
      setSubscribing(false);
    }
  };

  const doSwitch = async () => {
    if (!pendingSub) return;
    // Coach choice is mandatory (fixes round item 4) — the old
    // «بدون اختيار مدرب الآن» path no longer exists, in UI or payload.
    if (!switchCoach) { toast.error('اختيار المدرب إلزامي — اختر مدربك أولاً'); return; }
    setSwitching(true);
    try {
      await api.patch(`/subscriptions/${pendingSub.id}/switch`, {
        packageId: switchPkg || undefined,
        coachId: switchCoach,
      });
      toast.success('تم تحديث الخطة والمدرب');
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تغيير الخطة');
    } finally {
      setSwitching(false);
    }
  };

  const doUploadProof = async () => {
    const pay = pendingSub ? latestPayment(pendingSub) : null;
    if (!pay || !proofFile) { toast.error('اختر صورة إثبات الدفع أولاً'); return; }
    setUploadingProof(true);
    try {
      await uploadPaymentProof(pay.id, proofFile, method);
      setProofFile(null);
      toast.success('تم رفع إثبات الدفع — بانتظار مراجعة الإدارة');
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر رفع الإثبات');
    } finally {
      setUploadingProof(false);
    }
  };

  const selectedPkgObj = packages.find((p) => p.id === selectedPackage);
  const selectedCoachObj = coaches.find((c) => c.id === selectedCoach);

  // --- Coupon handlers ---
  const validateWizCoupon = async (code: string, amount: number) => {
    const res = await api.post<any>('/coupons/validate', { code, amount });
    return res;
  };

  const applyWizCoupon = async () => {
    const code = wizCouponInput.trim().toUpperCase();
    if (!code) { toast.error('اكتب كود الخصم أولاً'); return; }
    if (!selectedPkgObj) { toast.error('اختر الباقة أولاً عشان نتحقق من الكود على سعرها'); return; }
    setWizCouponBusy(true);
    try {
      const res = await validateWizCoupon(code, selectedPkgObj.price);
      if (!res?.valid) { toast.error(COUPON_REASON_AR[res?.reason] || 'كود الخصم غير صحيح'); return; }
      setWizCoupon({ code: res.coupon?.code || code, discount: Number(res.discount) || 0, total: Number(res.total) || 0 });
      toast.success('تم تطبيق كود الخصم');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر التحقق من كود الخصم');
    } finally {
      setWizCouponBusy(false);
    }
  };

  // Changing the package re-validates an applied wizard coupon against the
  // new price — a percentage discount must scale, a minimum may stop applying.
  const selectWizardPackage = async (id: string) => {
    setSelectedPackage(id);
    if (!wizCoupon) return;
    const pkg = packages.find((p) => p.id === id);
    if (!pkg) return;
    try {
      const res = await validateWizCoupon(wizCoupon.code, pkg.price);
      if (res?.valid) {
        setWizCoupon({ code: wizCoupon.code, discount: Number(res.discount) || 0, total: Number(res.total) || 0 });
      } else {
        setWizCoupon(null);
        toast.error('كود الخصم لم يعد ينطبق على الباقة الجديدة وتمت إزالته');
      }
    } catch {
      setWizCoupon(null);
    }
  };

  const applyPendingCoupon = async () => {
    if (!pendingSub) return;
    const code = couponInput.trim().toUpperCase();
    if (!code) { toast.error('اكتب كود الخصم أولاً'); return; }
    setCouponBusy(true);
    try {
      await api.patch(`/subscriptions/${pendingSub.id}/coupon`, { couponCode: code });
      setCouponInput('');
      toast.success('تم تطبيق كود الخصم — حوّل المبلغ الجديد الظاهر بالأسفل');
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تطبيق كود الخصم');
    } finally {
      setCouponBusy(false);
    }
  };

  const clearPendingCoupon = async () => {
    if (!pendingSub) return;
    setCouponBusy(true);
    try {
      await api.patch(`/subscriptions/${pendingSub.id}/coupon`, { couponCode: null });
      toast.success('تمت إزالة كود الخصم');
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إزالة كود الخصم');
    } finally {
      setCouponBusy(false);
    }
  };

  const copyTransferNumber = async (number: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedNumber(true);
      toast.success('تم نسخ رقم التحويل');
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch {
      toast.error('تعذر النسخ التلقائي — انسخ الرقم يدوياً');
    }
  };

  const pickProofFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('اختر ملف صورة لإثبات التحويل'); return; }
    setProofFile(file);
  };

  const pendingPay = pendingSub ? latestPayment(pendingSub) : null;
  const currentStep: 1 | 2 | 3 = !pendingSub ? 1
    : (pendingPay?.proofImageUrl && pendingPay.status === 'PENDING') ? 3 : 2;
  const waLink = whatsappLink(payNumbers.socialWhatsapp);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-foreground">اشتراكي</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            اختر باقتك ومدربك، وادفع على أرقام الإدارة (فودافون كاش أو انستا باي) وارفع الإثبات — الاشتراك يُفعَّل بعد تأكيد الإدارة للدفع.
          </p>
        </div>

        {!loading && !failed && !activeSub && (
          <div className="rounded-2xl border border-border bg-card px-4 py-3">
            <StepsIndicator current={currentStep} />
          </div>
        )}

        {loading && <DashboardPageSkeleton variant="cards" />}

        {!loading && failed && (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <AlertCircle className="w-6 h-6 text-destructive" />
            <p className="text-sm text-muted-foreground">تعذر تحميل البيانات من الخادم</p>
            <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs" onClick={() => setReloadKey((k) => k + 1)}>إعادة المحاولة</Button>
          </div>
        )}

        {!loading && !failed && (
          <>
            {/* ---------- ACTIVE ---------- */}
            {activeSub && (
              <div className="rounded-2xl border border-green-500/30 bg-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground text-lg">{activeSub.package?.name || 'باقة'}</h3>
                      <p className="text-sm text-muted-foreground">
                        {activeSub.coach ? `مدربك: ${activeSub.coach.fullName}` : ''}
                        {activeSub.endDate ? ` · ينتهي ${formatShortDate(activeSub.endDate)}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge className={cn('font-semibold', STATUS_LABEL.ACTIVE.className)}>نشط</Badge>
                </div>
                {activeSub.endDate && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    متبقي {Math.max(0, Math.ceil((new Date(activeSub.endDate).getTime() - Date.now()) / 86400000))} يوم على انتهاء الاشتراك.
                  </p>
                )}
                <div className="mt-4 flex justify-end">
                  <Button size="sm" variant="outline" className="rounded-xl text-red-500 border-red-200 hover:bg-red-50" onClick={() => setCancelTarget(activeSub)}>
                    إلغاء الاشتراك
                  </Button>
                </div>
              </div>
            )}

            {/* ---------- PENDING: payment flow ---------- */}
            {pendingSub && (() => {
              const pay = latestPayment(pendingSub);
              const proofUnderReview = !!pay?.proofImageUrl && pay.status === 'PENDING';
              const rejected = pay?.status === 'FAILED';
              const switchable = !proofUnderReview;
              const number = method === 'VODAFONE_CASH' ? payNumbers.payment_vodafone_number : payNumbers.payment_instapay_number;
              const switchPkgObj = packages.find((p) => p.id === switchPkg);
              const switchCoachObj = coaches.find((c) => c.id === switchCoach);
              const switchDirty = switchable && (
                (switchPkg && switchPkg !== (pendingSub.packageId || pendingSub.package?.id)) ||
                (switchCoach && switchCoach !== (pendingSub.coachId || ''))
              );
              // Preview of the amount after saving a switch, coupon included.
              const switchPreviewAmount = (() => {
                if (!switchPkgObj) return pay?.amount;
                if (pay?.coupon && Number(pay.discountAmount) > 0) {
                  const raw = pay.coupon.type === 'PERCENTAGE'
                    ? (switchPkgObj.price * Number(pay.coupon.value)) / 100
                    : Number(pay.coupon.value);
                  return Math.max(0, switchPkgObj.price - Math.min(raw, switchPkgObj.price));
                }
                return switchPkgObj.price;
              })();
              return (
                <div className="rounded-2xl border border-amber-500/30 bg-card p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5 text-amber-500" />
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground text-lg">{pendingSub.package?.name || 'باقة'} — بانتظار الدفع</h3>
                        <p className="text-sm text-muted-foreground">
                          {pendingSub.coach ? `المدرب المختار: ${pendingSub.coach.fullName} · ` : ''}
                          المبلغ: {pay ? `${fmtMoney(pay.amount)} ${currencyLabel(pay.currency)}` : '—'}
                          {pay && Number(pay.discountAmount) > 0 && (
                            <span className="text-green-500 font-semibold">
                              {' '}(بعد خصم {fmtMoney(pay.discountAmount)} {currencyLabel(pay.currency)}
                              {pay.coupon?.code ? <> بكود <bdi>{pay.coupon.code}</bdi></> : ''})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <Badge className={cn('font-semibold', STATUS_LABEL.PENDING.className)}>{STATUS_LABEL.PENDING.label}</Badge>
                  </div>

                  {rejected && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm">
                      <p className="font-bold text-red-500 flex items-center gap-2"><XCircle className="w-4 h-4" /> تم رفض إثبات الدفع</p>
                      <p className="text-red-500/90 mt-1">سبب الرفض: {pay.rejectionReason || '—'}</p>
                      <p className="text-muted-foreground mt-1">صحّح المشكلة وارفع إثباتاً جديداً بالأسفل، أو غيّر خطتك.</p>
                    </div>
                  )}

                  {proofUnderReview && (
                    <div className="rounded-xl border border-border bg-secondary/30 px-4 py-3 text-sm flex flex-col sm:flex-row gap-4">
                      <div className="flex-1">
                        <p className="font-bold text-foreground">إثبات الدفع وصلنا وقيد مراجعة الإدارة</p>
                        <p className="text-muted-foreground mt-1">
                          استلمنا إثباتك ({getPaymentMethodLabel(pay.method)}) بمبلغ {fmtMoney(pay.amount)} {currencyLabel(pay.currency)}
                          {Number(pay.discountAmount) > 0 ? ` بعد خصم ${fmtMoney(pay.discountAmount)} ${currencyLabel(pay.currency)}${pay.coupon?.code ? ` بكود ${pay.coupon.code}` : ''}` : ''}
                          {' '}وحالة الدفعة: {PAYMENT_STATUS_LABEL[pay.status] || pay.status}.
                          بنراجع الإثبات ونفعّل اشتراكك في أقرب وقت، وهيفتح التواصل مع مدربك فور التأكيد.
                          تغيير الخطة مقفول أثناء المراجعة.
                        </p>
                        {waLink && (
                          <a href={waLink} target="_blank" rel="noreferrer" className="inline-flex mt-3">
                            <Button size="sm" variant="outline" className="rounded-xl font-bold">
                              <MessageCircle className="w-4 h-4 ml-2 text-green-500" />
                              الدفع علق معاك؟ كلمنا واتساب
                            </Button>
                          </a>
                        )}
                      </div>
                      {pay.proofImageUrl && (
                        <LightboxImage src={pay.proofImageUrl} alt="إثبات الدفع" className="w-24 h-24 object-cover rounded-xl border border-border" />
                      )}
                    </div>
                  )}

                  {/* Switch plan/coach — free until a proof is under review.
                      Fixes round item 4: rich package cards + coach cards
                      (same as the subscribe wizard), coach choice mandatory. */}
                  {switchable && (
                    <div className="rounded-xl border border-border p-4 space-y-4">
                      <p className="font-bold text-foreground text-sm flex items-center gap-2"><RefreshCw className="w-4 h-4 text-orange-500" /> تغيير الخطة أو المدرب (متاح قبل اعتماد الدفع)</p>
                      <div>
                        <p className="text-xs font-bold text-muted-foreground mb-2">الباقة</p>
                        <div className="grid md:grid-cols-3 gap-3">
                          {packages.map((pkg) => (
                            <PackageSelectCard key={pkg.id} pkg={pkg} selected={switchPkg === pkg.id} onSelect={setSwitchPkg} />
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-muted-foreground mb-2">المدرب <span className="text-orange-500">(الاختيار إلزامي)</span></p>
                        {coaches.length === 0 ? (
                          <p className="text-sm text-muted-foreground">لا يوجد مدربون متاحون حالياً.</p>
                        ) : (
                          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {coaches.map((c) => (
                              <CoachSelectCard key={c.id} coach={c} selected={switchCoach === c.id} onSelect={setSwitchCoach} />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <Button size="sm" onClick={doSwitch} disabled={switching || !switchCoach} className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">
                          {switching ? 'جاري الحفظ...' : 'حفظ التغيير'}
                        </Button>
                        {!switchCoach && (
                          <span className="text-xs text-amber-500 font-semibold">اختر مدربك أولاً — لا يمكن الحفظ بدون مدرب</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Payment instructions + proof upload */}
                  {!proofUnderReview && pay && (
                    <div className="rounded-xl border border-border p-4 space-y-4">
                      <p className="font-bold text-foreground text-sm flex items-center gap-2"><Wallet className="w-4 h-4 text-orange-500" /> خطوة الدفع</p>
                      <div className="grid grid-cols-2 gap-3">
                        {(['VODAFONE_CASH', 'INSTAPAY'] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setMethod(m)}
                            className={cn('rounded-xl border px-4 py-3 text-sm font-bold transition-colors', method === m ? 'border-orange-500 bg-orange-500/10 text-orange-500' : 'border-border text-foreground hover:bg-secondary/50')}
                          >
                            {m === 'VODAFONE_CASH' ? 'فودافون كاش' : 'انستا باي'}
                          </button>
                        ))}
                      </div>
                      {/* Discount coupon — typed code, applied on the pending
                          payment itself so the transfer amount drops for real */}
                      <div className="rounded-lg border border-dashed border-orange-500/40 bg-orange-500/5 px-4 py-3 space-y-2">
                        <p className="text-sm font-bold text-foreground flex items-center gap-2">
                          <Ticket className="w-4 h-4 text-orange-500" /> عندك كود خصم؟
                        </p>
                        {Number(pay.discountAmount) > 0 ? (
                          <div className="flex flex-wrap items-center gap-3 text-sm">
                            <span className="font-bold text-green-500">
                              الكود <bdi>{pay.coupon?.code || ''}</bdi> مطبق — خصم {fmtMoney(pay.discountAmount)} {currencyLabel(pay.currency)}
                            </span>
                            <Button size="sm" variant="outline" className="rounded-lg" disabled={couponBusy} onClick={clearPendingCoupon}>
                              إزالة الكود
                            </Button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              value={couponInput}
                              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                              onKeyDown={(e) => { if (e.key === 'Enter') applyPendingCoupon(); }}
                              placeholder="اكتب كود الخصم"
                              dir="ltr"
                              className="flex-1 min-w-40 rounded-xl border border-border bg-card px-3 py-2 text-sm font-bold text-foreground placeholder:font-normal placeholder:text-muted-foreground outline-none focus:border-orange-500"
                            />
                            <Button size="sm" disabled={couponBusy} onClick={applyPendingCoupon} className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">
                              {couponBusy ? 'جاري التحقق...' : 'تطبيق الكود'}
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="rounded-lg bg-secondary/40 px-4 py-3 text-sm space-y-1">
                        {Number(pay.discountAmount) > 0 && pendingSub.package?.price != null && (
                          <>
                            <p className="text-muted-foreground">
                              سعر الباقة: <span className="line-through">{fmtMoney(pendingSub.package.price)} {currencyLabel(pay.currency)}</span>
                            </p>
                            <p className="text-green-500 font-semibold">
                              خصم الكود{pay.coupon?.code ? <> <bdi>{pay.coupon.code}</bdi></> : ''}: −{fmtMoney(pay.discountAmount)} {currencyLabel(pay.currency)}
                            </p>
                          </>
                        )}
                        <p className="text-muted-foreground">حوّل <b className="text-foreground">{fmtMoney(pay.amount)} {currencyLabel(pay.currency)}</b> إلى رقم الإدارة:</p>
                        {number ? (
                          <div className="flex flex-wrap items-center gap-3 mt-1">
                            <p className="font-black text-lg text-foreground" dir="ltr">{String(number)}</p>
                            <Button size="sm" variant="outline" className="rounded-lg font-bold" onClick={() => copyTransferNumber(String(number))}>
                              {copiedNumber ? <Check className="w-4 h-4 ml-1 text-green-500" /> : <Copy className="w-4 h-4 ml-1" />}
                              {copiedNumber ? 'تم النسخ' : 'نسخ الرقم'}
                            </Button>
                          </div>
                        ) : (
                          <p className="text-amber-500 font-semibold mt-1">لم تُضف الإدارة رقم الدفع بعد — تواصل مع الإدارة لإتمام الدفع.</p>
                        )}
                        {payNumbers.payment_account_name && (
                          <p className="text-muted-foreground">
                            اسم صاحب الحساب: <b className="text-foreground">{String(payNumbers.payment_account_name)}</b> — تأكد منه قبل التحويل.
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-foreground">ارفع صورة إثبات التحويل</p>
                        <input ref={proofRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickProofFile(e.target.files?.[0])} />
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => proofRef.current?.click()}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') proofRef.current?.click(); }}
                          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                          onDragLeave={() => setDragOver(false)}
                          onDrop={(e) => { e.preventDefault(); setDragOver(false); pickProofFile(e.dataTransfer.files?.[0]); }}
                          className={cn(
                            'rounded-xl border border-dashed px-4 py-4 text-center cursor-pointer transition-colors',
                            dragOver ? 'border-orange-500 bg-orange-500/10' : 'border-border hover:border-orange-400 hover:bg-secondary/30'
                          )}
                        >
                          {proofPreview ? (
                            <div className="space-y-2">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <LightboxImage src={proofPreview} alt="معاينة إثبات التحويل" className="mx-auto max-h-52 rounded-xl border border-border object-contain" />
                              <p className="text-xs text-muted-foreground" dir="ltr">{proofFile?.name}</p>
                              <p className="text-xs font-semibold text-orange-500">دي الصورة اللي هتتبعت — اضغط على الصورة لتكبيرها، أو اضغط هنا لو عايز تغيّرها</p>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <Upload className="w-6 h-6 mx-auto text-muted-foreground" />
                              <p className="text-sm font-semibold text-foreground">اختيار صورة الإثبات أو اسحبها وسيبها هنا</p>
                              <p className="text-xs text-muted-foreground">هتشوف معاينة الصورة قبل ما تبعتها</p>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {proofFile && (
                            <Button variant="outline" className="rounded-xl" onClick={() => setProofFile(null)}>
                              <X className="w-4 h-4 ml-2" />
                              إلغاء الصورة
                            </Button>
                          )}
                          <Button onClick={doUploadProof} disabled={!proofFile || uploadingProof} className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">
                            {uploadingProof ? 'جاري الرفع...' : rejected ? 'إعادة رفع الإثبات' : 'إرسال الإثبات للمراجعة'}
                          </Button>
                          {!proofFile && <span className="text-xs text-muted-foreground">اختر صورة الإثبات أولاً عشان تقدر تبعتها</span>}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button size="sm" variant="outline" className="rounded-xl text-red-500 border-red-200 hover:bg-red-50" onClick={() => setCancelTarget(pendingSub)}>
                      إلغاء طلب الاشتراك
                    </Button>
                  </div>

                  {/* Sticky summary — always shows what will actually be paid
                      for, so a changed-but-unsaved selection can't be paid by
                      mistake. Sticks within this card while scrolling. */}
                  {switchable && pay && (
                    <div className="sticky bottom-3 z-30 rounded-2xl border border-orange-500/40 bg-card/95 backdrop-blur px-4 py-3 shadow-lg">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex-1 min-w-48 text-sm">
                          <p className="font-bold text-foreground">
                            {switchPkgObj?.name || pendingSub.package?.name || 'باقة'}
                            {switchCoachObj ? ` · مع ${switchCoachObj.fullName}` : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            المبلغ المطلوب تحويله: <b className="text-foreground">{fmtMoney(switchDirty ? switchPreviewAmount : pay.amount)} {currencyLabel(pay.currency)}</b>
                            {switchDirty && <span className="text-amber-500 font-bold"> — عندك تغييرات مش محفوظة، احفظها قبل الدفع</span>}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={doSwitch}
                          disabled={switching || !switchCoach || !switchDirty}
                          className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shrink-0"
                        >
                          {switching ? 'جاري الحفظ...' : switchDirty ? 'حفظ التغيير' : 'الاختيار محفوظ'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ---------- SUBSCRIBE WIZARD ---------- */}
            {!activeSub && !pendingSub && (
              <>
                {completeness === null && (
                  <ErrorBanner
                    message="تعذّر التحقق من اكتمال بياناتك — لا يمكن بدء الاشتراك قبل التحقق."
                    onRetry={() => setReloadKey((k) => k + 1)}
                  />
                )}
                {catalogFailed && (
                  <ErrorBanner
                    message="تعذّر تحميل الباقات أو المدربين من الخادم."
                    onRetry={() => setReloadKey((k) => k + 1)}
                  />
                )}

                {gateBlocked && (
                  <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 space-y-3">
                    <h3 className="font-bold text-foreground flex items-center gap-2"><Lock className="w-5 h-5 text-red-500" /> أكمل بياناتك الأساسية الأول</h3>
                    <p className="text-sm text-muted-foreground">
                      الاشتراك محتاج بيانات أساسية عشان مدربك يقدر يخدمك صح. الناقص:
                      {' '}<b className="text-foreground">{(completeness.missingEssential || []).map((f: string) => FIELD_LABELS[f] || f).join('، ')}</b>
                    </p>
                    <Button className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold" onClick={() => router.push('/dashboard/profile')}>
                      إكمال بياناتي
                    </Button>
                  </div>
                )}

                {needsPledge && (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 space-y-3">
                    <h3 className="font-bold text-foreground flex items-center gap-2"><HandHeart className="w-5 h-5 text-amber-500" /> بياناتك الأساسية كاملة — فاضل شوية تفاصيل</h3>
                    <p className="text-sm text-muted-foreground">
                      تقدر تشترك دلوقتي، بس فيه بيانات ناقصة ({(completeness.missingOther || []).map((f: string) => FIELD_LABELS[f] || f).join('، ')})
                      هتساعد مدربك يوصلك لأفضل نتيجة. اتعهد إنك هترجع تكملها؟
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Button onClick={doPledge} disabled={pledging} className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">
                        {pledging ? 'جاري التسجيل...' : 'أتعهد إني هرجع أكمل باقي بياناتي'}
                      </Button>
                      <Button variant="outline" className="rounded-xl" onClick={() => router.push('/dashboard/profile')}>أكملها الآن</Button>
                    </div>
                  </div>
                )}

                {gatePassed && (
                  <div className="space-y-6">
                    {/* Packages */}
                    <div>
                      <h2 className="font-black text-foreground text-lg mb-3">١) اختر خطتك</h2>
                      {packages.length === 0 ? (
                        <p className="text-sm text-muted-foreground">لا توجد باقات متاحة حالياً.</p>
                      ) : (
                        <div className="grid md:grid-cols-3 gap-4">
                          {packages.map((pkg) => (
                            <PackageSelectCard key={pkg.id} pkg={pkg} selected={selectedPackage === pkg.id} onSelect={selectWizardPackage} />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Coaches */}
                    <div>
                      <h2 className="font-black text-foreground text-lg mb-1">٢) اختر مدربك <span className="text-sm text-orange-500">(إلزامي)</span></h2>
                      <p className="text-xs text-muted-foreground mb-3">اختيار المدرب إلزامي لإتمام الاشتراك. تقدر تختار على طول، أو تفتح تفاصيل أي مدرب الأول. التواصل مع المدرب بيفتح بعد تأكيد الدفع.</p>
                      {coaches.length === 0 ? (
                        <p className="text-sm text-muted-foreground">لا يوجد مدربون متاحون حالياً.</p>
                      ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {coaches.map((c) => (
                            <CoachSelectCard key={c.id} coach={c} selected={selectedCoach === c.id} onSelect={setSelectedCoach} />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Discount coupon (optional) — validated against the
                        chosen package; the code travels with the subscribe
                        request and is persisted on the payment. */}
                    <div className="rounded-2xl border border-dashed border-orange-500/40 bg-orange-500/5 px-4 py-3 space-y-2">
                      <p className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Ticket className="w-4 h-4 text-orange-500" /> عندك كود خصم؟
                      </p>
                      {wizCoupon ? (
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <span className="font-bold text-green-500">
                            الكود <bdi>{wizCoupon.code}</bdi> مطبق — خصم {fmtMoney(wizCoupon.discount)} {currencyLabel(selectedPkgObj?.currency)}
                            {selectedPkgObj ? `، والمبلغ بعد الخصم ${fmtMoney(wizCoupon.total)} ${currencyLabel(selectedPkgObj.currency)} بدل ${fmtMoney(selectedPkgObj.price)}` : ''}
                          </span>
                          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => { setWizCoupon(null); setWizCouponInput(''); }}>
                            إزالة الكود
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            value={wizCouponInput}
                            onChange={(e) => setWizCouponInput(e.target.value.toUpperCase())}
                            onKeyDown={(e) => { if (e.key === 'Enter') applyWizCoupon(); }}
                            placeholder="اكتب كود الخصم"
                            dir="ltr"
                            className="flex-1 min-w-40 rounded-xl border border-border bg-card px-3 py-2 text-sm font-bold text-foreground placeholder:font-normal placeholder:text-muted-foreground outline-none focus:border-orange-500"
                          />
                          <Button size="sm" disabled={wizCouponBusy} onClick={applyWizCoupon} className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">
                            {wizCouponBusy ? 'جاري التحقق...' : 'تطبيق الكود'}
                          </Button>
                          {!selectedPackage && <span className="text-xs text-muted-foreground">اختر الباقة الأول عشان نتحقق من الكود على سعرها</span>}
                        </div>
                      )}
                    </div>

                    {/* Sticky summary bar — package + coach + amount + action,
                        always in reach while choosing. */}
                    <div className="sticky bottom-3 z-30 rounded-2xl border border-orange-500/40 bg-card/95 backdrop-blur px-4 py-3 shadow-lg">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex-1 min-w-48 text-sm">
                          <p className="font-bold text-foreground">
                            {selectedPkgObj ? selectedPkgObj.name : 'لم تختر باقة بعد'}
                            {selectedCoachObj ? ` · مع ${selectedCoachObj.fullName}` : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {selectedPkgObj ? (
                              wizCoupon ? (
                                <>المبلغ: <span className="line-through">{fmtMoney(selectedPkgObj.price)}</span>{' '}
                                <b className="text-green-500">{fmtMoney(wizCoupon.total)} {currencyLabel(selectedPkgObj.currency)}</b> بعد خصم الكود</>
                              ) : (
                                <>المبلغ: <b className="text-foreground">{fmtMoney(selectedPkgObj.price)} {currencyLabel(selectedPkgObj.currency)}</b></>
                              )
                            ) : 'اختر باقتك ومدربك للمتابعة'}
                            {selectedPackage && !selectedCoach && (
                              <span className="text-amber-500 font-bold"> — اختيار المدرب إلزامي</span>
                            )}
                          </p>
                        </div>
                        <Button
                          disabled={!selectedPackage || !selectedCoach}
                          onClick={() => setConfirmOpen(true)}
                          className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-black shrink-0"
                        >
                          <CreditCard className="w-5 h-5 ml-2" />
                          اشترك الآن{selectedPkgObj ? ` في ${selectedPkgObj.name}` : ''}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ---------- HISTORY (collapsible — old cancelled subs shouldn't
                take half the page) ---------- */}
            {history.length > 0 && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((o) => !o)}
                  aria-expanded={historyOpen}
                  className="w-full flex items-center justify-between rounded-xl border border-border bg-card px-5 py-3.5 hover:bg-secondary/30 transition-colors"
                >
                  <span className="font-bold text-foreground">اشتراكات سابقة ({history.length})</span>
                  <ChevronDown className={cn('w-5 h-5 text-muted-foreground transition-transform', historyOpen && 'rotate-180')} />
                </button>
                {historyOpen && history.map((sub) => {
                  const st = STATUS_LABEL[sub.status] || { label: sub.status, className: 'bg-secondary text-muted-foreground border-border' };
                  const pay = latestPayment(sub);
                  return (
                    <div key={sub.id} className="rounded-xl border border-border bg-card px-5 py-4 flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-bold text-foreground">{sub.package?.name || 'باقة'}</p>
                        <p className="text-xs text-muted-foreground">
                          {sub.coach?.fullName ? `المدرب: ${sub.coach.fullName} · ` : ''}
                          {formatShortDate(sub.createdAt)}
                          {pay?.status === 'FAILED' && pay.rejectionReason ? ` · رُفض الدفع: ${pay.rejectionReason}` : ''}
                        </p>
                        {sub.startDate && (
                          <p className="text-xs text-muted-foreground">
                            فترة الاشتراك: من {formatShortDate(sub.startDate)}
                            {(sub.endDate || sub.cancelledAt) ? ` إلى ${formatShortDate(sub.endDate || sub.cancelledAt)}` : ''}
                          </p>
                        )}
                        {sub.status === 'CANCELLED' && sub.cancelledByRole && (
                          <p className="text-xs text-muted-foreground">
                            أُلغي بواسطة: {cancelledByLabel(sub, true)}
                            {sub.cancelledAt ? ` · ${formatShortDate(sub.cancelledAt)}` : ''}
                          </p>
                        )}
                        {sub.status === 'CANCELLED' && sub.cancellationReason && (
                          <p className="text-xs text-foreground">
                            سبب الإلغاء: {sub.cancellationReason}
                          </p>
                        )}
                      </div>
                      <Badge className={cn('font-semibold', st.className)}>{st.label}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Cancel-with-reason dialog (reason + actor recorded on the sub) */}
      <CancelSubscriptionDialog
        open={!!cancelTarget}
        onOpenChange={(open) => { if (!open) setCancelTarget(null); }}
        subscriptionId={cancelTarget?.id ?? null}
        packageName={cancelTarget?.package?.name}
        onCancelled={() => setReloadKey((k) => k + 1)}
      />

      {/* Confirm subscribe dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الاشتراك</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من الاشتراك في خطة «{selectedPkgObj?.name || ''}»
              {selectedCoachObj ? ` مع المدرب ${selectedCoachObj.fullName}` : ''}
              {selectedPkgObj
                ? wizCoupon
                  ? ` مقابل ${fmtMoney(wizCoupon.total)} ${currencyLabel(selectedPkgObj.currency)} بعد خصم ${fmtMoney(wizCoupon.discount)} ${currencyLabel(selectedPkgObj.currency)} بكود ${wizCoupon.code} (السعر قبل الخصم ${fmtMoney(selectedPkgObj.price)} ${currencyLabel(selectedPkgObj.currency)})`
                  : ` مقابل ${fmtMoney(selectedPkgObj.price)} ${currencyLabel(selectedPkgObj.currency)}`
                : ''}؟
              بعد التأكيد هتلاقي تعليمات الدفع هنا في نفس الصفحة.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel className="rounded-lg">تراجع</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-lg bg-orange-600 hover:bg-orange-700 text-white"
              disabled={subscribing}
              onClick={(e) => { e.preventDefault(); doSubscribe(); }}
            >
              {subscribing ? 'جاري الإنشاء...' : 'نعم، اشترك'}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense fallback={<DashboardLayout><DashboardPageSkeleton variant="cards" /></DashboardLayout>}>
      <SubscriptionPageInner />
    </Suspense>
  );
}
