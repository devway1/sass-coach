'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

/**
 * Coach: «تفاصيل المتدرب» — the trainee's complete file in one page:
 * personal/health/training data, subscription history (with cancellation
 * provenance), all plans with builder jumps, and activity counters, plus
 * quick actions to his check-ins review and the messages page. Data comes
 * from GET /coaches/me/trainees/:id, which only serves the coach's OWN
 * trainees (404 otherwise).
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, ApiError, PHOTO_TYPE_LABELS, type ProgressPhoto } from '@/lib/api';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { ErrorState } from '@/components/dashboard/api-feedback';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';
import {
  ArrowRight, ClipboardCheck, MessageCircle, Dumbbell, Utensils, Plus, Eye,
  FileText, AlertTriangle, CreditCard, Activity, User as UserIcon, HeartPulse, Mail, Phone, Camera,
} from 'lucide-react';
import { toast } from 'sonner';

const GOAL_LABELS: Record<string, string> = {
  MUSCLE_GAIN: 'بناء عضلات', FAT_LOSS: 'خسارة دهون', BODY_RECOMPOSITION: 'إعادة تشكيل الجسم',
  FITNESS: 'لياقة عامة', COMPETITION: 'منافسات',
};
const ACTIVITY_LABELS: Record<string, string> = {
  SEDENTARY: 'خامل', LIGHT: 'خفيف', MODERATE: 'متوسط', ACTIVE: 'نشيط', VERY_ACTIVE: 'نشيط جدًا',
};
const GENDER_LABELS: Record<string, string> = { MALE: 'ذكر', FEMALE: 'أنثى' };
const SUB_CHIP: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'نشط', cls: 'bg-green-500/15 text-green-600 dark:text-green-400' },
  PENDING: { label: 'بانتظار التأكيد', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  EXPIRED: { label: 'منتهي', cls: 'bg-secondary text-muted-foreground' },
  CANCELLED: { label: 'ملغي', cls: 'bg-red-500/15 text-red-600 dark:text-red-400' },
};
const PLAN_CHIP: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'نشطة', cls: 'bg-green-500/15 text-green-600 dark:text-green-400' },
  DRAFT: { label: 'مسودة', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  ARCHIVED: { label: 'مؤرشفة', cls: 'bg-secondary text-muted-foreground' },
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-secondary/40 px-3 py-2">
      <p className="text-[11px] text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-foreground break-words">{value ?? '—'}</p>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
      <h3 className="font-bold text-foreground flex items-center gap-2">{icon}{title}</h3>
      {children}
    </div>
  );
}

const dash = (v: any) => (v === null || v === undefined || v === '' ? '—' : v);
const withUnit = (v: any, unit: string) => (v === null || v === undefined ? '—' : `${v} ${unit}`);

export default function CoachTraineeDetailsPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [data, setData] = useState<any>(null);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await api.get<any>(`/coaches/me/trainees/${id}`);
        setData(res);
        // Standalone progress photos (uploaded outside weekly check-ins):
        // the section below shows the latest one per angle.
        api.get<ProgressPhoto[]>(`/progress-photos?traineeId=${id}`)
          .then((list) => setPhotos(Array.isArray(list) ? list : []))
          .catch(() => setPhotos([]));
      } catch (e) {
        // Only a real 404 means "not your trainee"; a dead server must not
        // masquerade as a deleted trainee.
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, reloadKey]);

  const p = data?.traineeProfile || {};
  const completenessPct: number =
    typeof data?.dataCompleteness === 'number' ? data.dataCompleteness : data?.dataCompleteness?.percent ?? 100;
  const equipment = Array.isArray(p.availableEquipment)
    ? p.availableEquipment.join('، ')
    : p.availableEquipment
      ? JSON.stringify(p.availableEquipment)
      : null;
  const currentSub = (data?.subscriptions || []).find((s: any) => s.status === 'ACTIVE') || (data?.subscriptions || [])[0];

  return (
    <CoachLayout>
      <div className="space-y-6">
        <Link href="/coach/dashboard/trainees" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowRight className="w-4 h-4" />
          عودة إلى المتدربين
        </Link>

        {loading && <DashboardPageSkeleton variant="home" />}

        {!loading && loadFailed && (
          <ErrorState
            title="تعذّر تحميل بيانات المتدرب"
            description="حدثت مشكلة أثناء الاتصال بالخادم. جرّب مرة أخرى بعد لحظات."
            onRetry={() => { setLoading(true); setLoadFailed(false); setReloadKey((k) => k + 1); }}
          />
        )}

        {!loading && notFound && (
          <div className="bg-card border border-dashed border-border rounded-2xl p-10 text-center space-y-2">
            <p className="font-bold text-foreground">المتدرب غير موجود</p>
            <p className="text-sm text-muted-foreground">هذا المتدرب ليس من متدربيك أو تم حذفه.</p>
          </div>
        )}

        {!loading && data && (
          <>
            {/* Header */}
            <div className="bg-card border border-border rounded-2xl p-5 flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <span className="w-16 h-16 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center font-black text-2xl overflow-hidden shrink-0">
                  {data.avatarUrl || data.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={data.avatarUrl || data.avatar} alt={data.fullName} className="w-full h-full object-cover" />
                  ) : (
                    (data.fullName || '؟').trim().charAt(0)
                  )}
                </span>
                <div className="space-y-1">
                  <h1 className="text-xl font-black text-foreground">{data.fullName}</h1>
                  <p className="text-sm text-muted-foreground flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{data.email}</span>
                    {data.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{data.phone}</span>}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {currentSub ? (
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${SUB_CHIP[currentSub.status]?.cls}`}>
                        {currentSub.packageName || 'باقة'} — {SUB_CHIP[currentSub.status]?.label}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">لا يوجد اشتراك</span>
                    )}
                    {completenessPct < 100 && (
                      <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="w-3 h-3" />
                        البيانات مكتملة بنسبة {completenessPct}% فقط
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/coach/dashboard/check-ins?traineeId=${data.id}`}>
                  <Button variant="outline" className="rounded-xl">
                    <ClipboardCheck className="w-4 h-4 ml-1" />
                    المتابعات ({data.stats?.checkInsCount ?? 0})
                  </Button>
                </Link>
                <Link href="/coach/dashboard/messages">
                  <Button variant="outline" className="rounded-xl">
                    <MessageCircle className="w-4 h-4 ml-1" />
                    مراسلة
                  </Button>
                </Link>
              </div>
            </div>

            {/* Start / current photos — latest standalone photo per angle */}
            {(() => {
              const standalone = photos.filter((ph) => !ph.checkInId);
              const latestByType = new Map<string, ProgressPhoto>();
              for (const ph of [...standalone].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))) {
                if (!latestByType.has(ph.type)) latestByType.set(ph.type, ph);
              }
              const slots: Array<'FRONT' | 'SIDE_LEFT' | 'SIDE_RIGHT' | 'BACK' | 'SIDE'> = ['FRONT', 'SIDE_LEFT', 'SIDE_RIGHT', 'BACK'];
              if (latestByType.has('SIDE')) slots.push('SIDE');
              return (
                <Section
                  title="صور البداية / الحالية"
                  icon={<Camera className="w-5 h-5 text-orange-500" />}
                >
                  <p className="text-xs text-muted-foreground -mt-1">
                    أحدث صورة لكل زاوية — رفعها المتدرب من صفحة تقدمه، خارج المتابعات الأسبوعية.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {slots.map((slot) => {
                      const ph = latestByType.get(slot);
                      return (
                        <div key={slot} className="space-y-1.5">
                          {ph ? (
                            <LightboxImage src={ph.url} alt={PHOTO_TYPE_LABELS[slot]} className="w-full aspect-[3/4] object-cover rounded-xl border border-border hover:opacity-90 transition-opacity" />
                          ) : (
                            <div className="w-full aspect-[3/4] rounded-xl border border-dashed border-border flex items-center justify-center text-muted-foreground text-xs font-semibold bg-secondary/30">
                              لم تُرفع بعد
                            </div>
                          )}
                          <p className="text-xs font-bold text-foreground text-center">{PHOTO_TYPE_LABELS[slot]}</p>
                          {ph && (
                            <p className="text-[11px] text-muted-foreground text-center">
                              {formatDate(ph.createdAt)}{ph.weight != null ? ` · ${ph.weight} كجم` : ''}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {standalone.length === 0 && (
                    <p className="text-sm text-muted-foreground">لم يرفع المتدرب أي صور بداية بعد — ستظهر هنا فور رفعها.</p>
                  )}
                </Section>
              );
            })()}

            <div className="grid lg:grid-cols-2 gap-4 items-start">
              <Section title="البيانات الأساسية" icon={<UserIcon className="w-5 h-5 text-orange-500" />}>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <Field label="العمر" value={dash(p.age)} />
                  <Field label="النوع" value={p.gender ? GENDER_LABELS[p.gender] || p.gender : '—'} />
                  <Field label="الهدف" value={p.goal ? GOAL_LABELS[p.goal] || p.goal : '—'} />
                  <Field label="الدولة" value={dash(p.country)} />
                  <Field label="المدينة" value={dash(p.city)} />
                  <Field label="مستوى النشاط" value={p.activityLevel ? ACTIVITY_LABELS[p.activityLevel] || p.activityLevel : '—'} />
                  <Field label="الطول" value={withUnit(p.height, 'سم')} />
                  <Field label="الوزن الحالي" value={withUnit(p.currentWeight, 'كجم')} />
                  <Field label="الوزن المستهدف" value={withUnit(p.targetWeight, 'كجم')} />
                  <Field label="نسبة الدهون" value={p.bodyFatPercentage != null ? `${p.bodyFatPercentage}%` : '—'} />
                  <Field label="تاريخ بدء التدريب" value={p.startDate ? formatDate(p.startDate) : '—'} />
                  <Field label="تعهد استكمال البيانات" value={p.dataPledge ? 'وقّع التعهد' : '—'} />
                </div>
              </Section>

              <Section title="الصحة ونمط الحياة" icon={<HeartPulse className="w-5 h-5 text-orange-500" />}>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <Field label="أمراض مزمنة" value={dash(p.chronicDiseases)} />
                  <Field label="إصابات" value={dash(p.injuries)} />
                  <Field label="عمليات سابقة" value={dash(p.surgeries)} />
                  <Field label="أدوية" value={dash(p.medications)} />
                  <Field label="حساسية طعام" value={dash(p.foodAllergies)} />
                  <Field label="العمل" value={dash(p.workplace)} />
                  <Field label="ساعات النوم" value={withUnit(p.sleepHours, 'ساعة')} />
                  <Field label="وجبات يوميًا" value={dash(p.mealsPerDay)} />
                  <Field label="مياه يوميًا" value={withUnit(p.waterLiters, 'لتر')} />
                  <Field label="مستوى التوتر" value={dash(p.stressLevel)} />
                </div>
              </Section>

              <Section title="خبرة التدريب" icon={<Dumbbell className="w-5 h-5 text-orange-500" />}>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <Field label="يتدرب حاليًا" value={p.currentlyTraining ? 'نعم' : 'لا'} />
                  <Field label="سنوات الخبرة" value={dash(p.trainingYears)} />
                  <Field label="مكان التدريب" value={dash(p.trainingLocation)} />
                  <div className="col-span-2 md:col-span-3">
                    <Field label="المعدات المتاحة" value={dash(equipment)} />
                  </div>
                </div>
              </Section>

              <Section title="النشاط والمتابعات" icon={<Activity className="w-5 h-5 text-orange-500" />}>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="عدد المتابعات" value={data.stats?.checkInsCount ?? 0} />
                  <Field label="صور التقدم" value={data.stats?.progressPhotosCount ?? 0} />
                  <Field
                    label="آخر متابعة"
                    value={data.stats?.lastCheckIn ? `الأسبوع ${data.stats.lastCheckIn.weekNumber ?? '—'} · ${formatDate(data.stats.lastCheckIn.createdAt)}` : 'لا توجد بعد'}
                  />
                  <Field label="طلبات تعديل معلقة" value={data.stats?.pendingChangeRequests ?? 0} />
                </div>
                <Link href={`/coach/dashboard/check-ins?traineeId=${data.id}`}>
                  <Button className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 text-white mt-1">
                    <ClipboardCheck className="w-4 h-4 ml-1" />
                    فتح متابعات هذا المتدرب والرد عليها
                  </Button>
                </Link>
              </Section>
            </div>

            {/* Plans */}
            <Section title="الخطط" icon={<FileText className="w-5 h-5 text-orange-500" />}>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  {
                    kind: 'تمرين', icon: <Dumbbell className="w-4 h-4 text-orange-500" />,
                    plans: data.workoutPlans || [], base: '/coach/dashboard/training-programs', countKey: 'days', countLabel: 'يوم',
                  },
                  {
                    kind: 'تغذية', icon: <Utensils className="w-4 h-4 text-orange-500" />,
                    plans: data.nutritionPlans || [], base: '/coach/dashboard/nutrition-plans', countKey: 'meals', countLabel: 'وجبة',
                  },
                ].map((g) => (
                  <div key={g.kind} className="space-y-2">
                    <p className="text-sm font-bold text-foreground flex items-center gap-1.5">{g.icon} خطط ال{g.kind}</p>
                    {g.plans.length === 0 && (
                      <p className="text-sm text-muted-foreground rounded-xl bg-secondary/40 px-3 py-2">لا توجد خطة {g.kind} بعد.</p>
                    )}
                    {g.plans.map((plan: any) => (
                      <div key={plan.id} className="flex items-center justify-between gap-2 rounded-xl bg-secondary/40 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{plan.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {plan._count?.[g.countKey] ?? 0} {g.countLabel} · {formatDate(plan.createdAt)}
                            {plan.pdfUrl ? ' · معها ملف PDF' : ''}
                          </p>
                        </div>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${PLAN_CHIP[plan.status]?.cls}`}>{PLAN_CHIP[plan.status]?.label}</span>
                          <Link href={`${g.base}?edit=${plan.id}`}>
                            <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs">
                              <Eye className="w-3.5 h-3.5 ml-1" /> فتح
                            </Button>
                          </Link>
                        </span>
                      </div>
                    ))}
                    <Link href={`${g.base}?trainee=${data.id}`}>
                      <Button size="sm" className="rounded-lg bg-orange-500 hover:bg-orange-600 text-white">
                        <Plus className="w-3.5 h-3.5 ml-1" />
                        إنشاء خطة {g.kind} جديدة
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </Section>

            {/* Subscriptions */}
            <Section title="سجل الاشتراكات" icon={<CreditCard className="w-5 h-5 text-orange-500" />}>
              {(data.subscriptions || []).length === 0 && (
                <p className="text-sm text-muted-foreground">لا توجد اشتراكات لهذا المتدرب.</p>
              )}
              <div className="space-y-2">
                {(data.subscriptions || []).map((s: any) => (
                  <div key={s.id} className="rounded-xl bg-secondary/40 px-3 py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-foreground">
                        {s.packageName || 'باقة'}
                        {s.price != null && <span className="text-muted-foreground font-normal"> · {s.price} {s.currency === 'SAR' ? 'ر.س' : 'ج.م'}</span>}
                        {!s.isMySubscription && s.coachName && <span className="text-muted-foreground font-normal"> · مع المدرب {s.coachName}</span>}
                      </p>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${SUB_CHIP[s.status]?.cls}`}>{SUB_CHIP[s.status]?.label}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      من {s.startDate ? formatDate(s.startDate) : '—'} إلى {s.endDate ? formatDate(s.endDate) : '—'}
                    </p>
                    {s.status === 'CANCELLED' && (s.cancellationReason || s.cancelledByName || s.cancelledByRole) && (
                      <p className="text-[11px] text-red-600 dark:text-red-400">
                        أُلغي {s.cancelledAt ? `بتاريخ ${formatDate(s.cancelledAt)} ` : ''}
                        {s.cancelledByRole === 'TRAINEE' ? 'بواسطة المتدرب نفسه' : s.cancelledByRole === 'COACH' ? `بواسطة المدرب ${s.cancelledByName || ''}` : s.cancelledByRole ? 'بواسطة الإدارة' : ''}
                        {s.cancellationReason ? ` — السبب: ${s.cancellationReason}` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          </>
        )}
      </div>
    </CoachLayout>
  );
}
