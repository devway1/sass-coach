'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError, uploadPaymentProof } from '@/lib/api';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { FIELD_LABELS } from '@/components/dashboard/trainee-data-form';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, formatShortDate, getPaymentMethodLabel, currencyLabel } from '@/lib/utils';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  CreditCard, AlertCircle, CheckCircle2, Clock, XCircle, Upload, UserCheck,
  Eye, HandHeart, Wallet, RefreshCw, Lock,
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
        </div>
      </div>
      {!accepting && <p className="text-xs text-red-500 font-semibold">لا يستقبل عملاء جدد حالياً</p>}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={!accepting}
          onClick={() => onSelect(coach.id)}
          className={cn('rounded-lg flex-1 font-bold', selected ? 'bg-green-500 hover:bg-green-600 text-white' : 'bg-orange-500 hover:bg-orange-600 text-white')}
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

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [subsData, pkgs, coachList, comp, pub] = await Promise.all([
        api.get<any>('/subscriptions'),
        api.get<any[]>('/packages', { auth: false }).catch(() => []),
        api.get<any[]>('/coaches', { auth: false }).catch(() => []),
        api.get<any>('/trainees/me/completeness').catch(() => null),
        api.get<any>('/settings/public', { auth: false }).catch(() => ({})),
      ]);
      setSubs(Array.isArray(subsData) ? subsData : subsData?.items || []);
      setPackages(Array.isArray(pkgs) ? pkgs : []);
      setCoaches(Array.isArray(coachList) ? coachList : []);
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
      });
      setConfirmOpen(false);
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

  const cancel = async (id: string) => {
    setCancellingId(id);
    try {
      await api.post(`/subscriptions/${id}/cancel`);
      toast.success('تم إلغاء الاشتراك');
      setConfirmCancelId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'تعذر إلغاء الاشتراك');
    } finally {
      setCancellingId(null);
    }
  };

  const selectedPkgObj = packages.find((p) => p.id === selectedPackage);
  const selectedCoachObj = coaches.find((c) => c.id === selectedCoach);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-foreground">اشتراكي</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            اختر باقتك ومدربك، وادفع على أرقام الإدارة (فودافون كاش أو انستا باي) وارفع الإثبات — الاشتراك يُفعَّل بعد تأكيد الإدارة للدفع.
          </p>
        </div>

        {loading && <LoadingNote />}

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
                  {confirmCancelId === activeSub.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-red-500">تأكيد إلغاء الاشتراك؟</span>
                      <Button size="sm" disabled={cancellingId === activeSub.id} onClick={() => cancel(activeSub.id)} className="rounded-xl bg-red-500 hover:bg-red-600 text-white">
                        {cancellingId === activeSub.id ? 'جارٍ الإلغاء...' : 'نعم، إلغاء'}
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setConfirmCancelId(null)}>تراجع</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" className="rounded-xl text-red-500 border-red-200 hover:bg-red-50" onClick={() => setConfirmCancelId(activeSub.id)}>
                      إلغاء الاشتراك
                    </Button>
                  )}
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
                          المبلغ: {pay ? `${pay.amount} ${currencyLabel(pay.currency)}` : '—'}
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
                        <p className="font-bold text-foreground">إثبات الدفع قيد مراجعة الإدارة</p>
                        <p className="text-muted-foreground mt-1">
                          استلمنا إثباتك ({getPaymentMethodLabel(pay.method)}) وحالة الدفعة: {PAYMENT_STATUS_LABEL[pay.status] || pay.status}.
                          هيتم تفعيل اشتراكك وفتح التواصل مع مدربك فور التأكيد. تغيير الخطة مقفول أثناء المراجعة.
                        </p>
                      </div>
                      {pay.proofImageUrl && (
                        <img src={pay.proofImageUrl} alt="إثبات الدفع" className="w-24 h-24 object-cover rounded-xl border border-border" />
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
                        <Button size="sm" onClick={doSwitch} disabled={switching || !switchCoach} className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold">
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
                      <div className="rounded-lg bg-secondary/40 px-4 py-3 text-sm">
                        <p className="text-muted-foreground">حوّل <b className="text-foreground">{pay.amount} {currencyLabel(pay.currency)}</b> إلى رقم الإدارة:</p>
                        {number ? (
                          <p className="font-black text-lg text-foreground mt-1" dir="ltr">{String(number)}</p>
                        ) : (
                          <p className="text-amber-500 font-semibold mt-1">لم تُضف الإدارة رقم الدفع بعد — تواصل مع الإدارة لإتمام الدفع.</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-foreground">ارفع صورة إثبات التحويل</p>
                        <input ref={proofRef} type="file" accept="image/*" className="hidden" onChange={(e) => setProofFile(e.target.files?.[0] || null)} />
                        <div className="flex flex-wrap items-center gap-3">
                          <Button variant="outline" className="rounded-xl" onClick={() => proofRef.current?.click()}>
                            <Upload className="w-4 h-4 ml-2" />
                            {proofFile ? proofFile.name : 'اختيار صورة الإثبات'}
                          </Button>
                          <Button onClick={doUploadProof} disabled={!proofFile || uploadingProof} className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold">
                            {uploadingProof ? 'جاري الرفع...' : rejected ? 'إعادة رفع الإثبات' : 'إرسال الإثبات للمراجعة'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end">
                    {confirmCancelId === pendingSub.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-red-500">تأكيد إلغاء الطلب؟</span>
                        <Button size="sm" disabled={cancellingId === pendingSub.id} onClick={() => cancel(pendingSub.id)} className="rounded-xl bg-red-500 hover:bg-red-600 text-white">
                          {cancellingId === pendingSub.id ? 'جارٍ الإلغاء...' : 'نعم، إلغاء'}
                        </Button>
                        <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setConfirmCancelId(null)}>تراجع</Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" className="rounded-xl text-red-500 border-red-200 hover:bg-red-50" onClick={() => setConfirmCancelId(pendingSub.id)}>
                        إلغاء طلب الاشتراك
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ---------- SUBSCRIBE WIZARD ---------- */}
            {!activeSub && !pendingSub && (
              <>
                {completeness === null && <LoadingNote />}

                {gateBlocked && (
                  <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 space-y-3">
                    <h3 className="font-bold text-foreground flex items-center gap-2"><Lock className="w-5 h-5 text-red-500" /> أكمل بياناتك الأساسية الأول</h3>
                    <p className="text-sm text-muted-foreground">
                      الاشتراك محتاج بيانات أساسية عشان مدربك يقدر يخدمك صح. الناقص:
                      {' '}<b className="text-foreground">{(completeness.missingEssential || []).map((f: string) => FIELD_LABELS[f] || f).join('، ')}</b>
                    </p>
                    <Button className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold" onClick={() => router.push('/dashboard/profile')}>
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
                      <Button onClick={doPledge} disabled={pledging} className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold">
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
                            <PackageSelectCard key={pkg.id} pkg={pkg} selected={selectedPackage === pkg.id} onSelect={setSelectedPackage} />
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

                    <div className="space-y-2">
                      <Button
                        disabled={!selectedPackage || !selectedCoach}
                        onClick={() => setConfirmOpen(true)}
                        className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-base py-6"
                      >
                        <CreditCard className="w-5 h-5 ml-2" />
                        اشترك الآن{selectedPkgObj ? ` في ${selectedPkgObj.name}` : ''}
                      </Button>
                      {selectedPackage && !selectedCoach && (
                        <p className="text-xs text-amber-500 font-semibold text-center">اختر مدربك أولاً — اختيار المدرب إلزامي لإتمام الاشتراك</p>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ---------- HISTORY ---------- */}
            {history.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-bold text-foreground">اشتراكات سابقة</h2>
                {history.map((sub) => {
                  const st = STATUS_LABEL[sub.status] || { label: sub.status, className: 'bg-secondary text-muted-foreground border-border' };
                  const pay = latestPayment(sub);
                  return (
                    <div key={sub.id} className="rounded-xl border border-border bg-card px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-foreground">{sub.package?.name || 'باقة'}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatShortDate(sub.createdAt)}
                          {pay?.status === 'FAILED' && pay.rejectionReason ? ` · رُفض الدفع: ${pay.rejectionReason}` : ''}
                        </p>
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

      {/* Confirm subscribe dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الاشتراك</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من الاشتراك في خطة «{selectedPkgObj?.name || ''}»
              {selectedCoachObj ? ` مع المدرب ${selectedCoachObj.fullName}` : ''}
              {selectedPkgObj ? ` مقابل ${selectedPkgObj.price} ${currencyLabel(selectedPkgObj.currency)}` : ''}؟
              بعد التأكيد هتلاقي تعليمات الدفع هنا في نفس الصفحة.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel className="rounded-lg">تراجع</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-lg bg-orange-500 hover:bg-orange-600 text-white"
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
    <Suspense fallback={<DashboardLayout><LoadingNote /></DashboardLayout>}>
      <SubscriptionPageInner />
    </Suspense>
  );
}
