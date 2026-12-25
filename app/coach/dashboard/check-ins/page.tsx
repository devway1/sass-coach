'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  AchievementDef,
  CheckIn,
  CoachTrainee,
  PHOTO_TYPE_LABELS,
  ProgressPhotoType,
  awardAchievement,
  getAchievements,
  getMyTrainees,
  getTraineeAchievements,
  getTraineeCheckIns,
  sendCheckInFeedback,
  tokenStore,
} from '@/lib/api';
import { toast } from 'sonner';
import { api, PHOTO_TYPE_LABELS as PHOTO_LABELS, type ProgressPhoto } from '@/lib/api';
import { FIELD_LABELS } from '@/components/dashboard/trainee-data-form';
import { ConfirmDeleteDialog } from '@/components/dashboard/api-feedback';
import { ListSkeleton } from '@/components/dashboard/skeletons';
import { CancelSubscriptionDialog, cancelledByLabel } from '@/components/dashboard/cancel-subscription-dialog';
import { formatShortDate } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Dumbbell,
  MessageSquare,
  Pencil,
  XCircle,
  Ruler,
  Scale,
  Send,
  Trash2,
  Trophy,
  Users,
  Utensils,
} from 'lucide-react';

type ReviewCheckIn = CheckIn & { traineeName: string; traineeAvatar?: string | null };

/** Angle slots in display order (legacy SIDE kept for photos uploaded before the left/right split). */
const PHOTO_SLOTS: ProgressPhotoType[] = ['FRONT', 'SIDE_LEFT', 'SIDE_RIGHT', 'SIDE', 'BACK'];

const MEASUREMENT_LABELS: Record<string, string> = {
  chest: 'الصدر',
  waist: 'الخصر',
  hips: 'الأرداف',
  arm: 'الذراع',
  thigh: 'الفخذ',
};

const CHANGE_REQUEST_STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'قيد المراجعة', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  DONE: { label: 'تم التنفيذ', className: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' },
  DISMISSED: { label: 'مرفوض', className: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' },
};

/** Only real URLs may render as images — bare filenames/demo placeholders are skipped. */
function isRealUrl(url?: string | null): url is string {
  return !!url && /^(https?:\/\/|data:image\/)/i.test(url);
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function CoachCheckInsPage() {
  const [trainees, setTrainees] = useState<CoachTrainee[]>([]);
  const [checkIns, setCheckIns] = useState<ReviewCheckIn[]>([]);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [achDefs, setAchDefs] = useState<AchievementDef[]>([]);
  const [earnedMap, setEarnedMap] = useState<Record<string, string>>({});
  const [achLoading, setAchLoading] = useState(false);
  const [awardingId, setAwardingId] = useState<string | null>(null);
  const [standalonePhotos, setStandalonePhotos] = useState<ProgressPhoto[]>([]);
  // FIX 6: the selected trainee's plans — the coach edits/deletes them from
  // this review page too, not only from the plan builders.
  const router = useRouter();
  const [traineeWorkoutPlans, setTraineeWorkoutPlans] = useState<any[]>([]);
  const [traineeNutritionPlans, setTraineeNutritionPlans] = useState<any[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [planDeleteTarget, setPlanDeleteTarget] = useState<{ kind: 'workout' | 'nutrition'; id: string; title: string } | null>(null);
  // Plan change requests («طلبات التعديل») of the selected trainee.
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [crLoading, setCrLoading] = useState(false);
  // Subscription of the selected trainee («اشتراك المتدرب») — the coach sees
  // its state here and can cancel it (reason mandatory; same endpoint and
  // rules as the trainee's and the admin's cancel).
  const [traineeSub, setTraineeSub] = useState<any | null>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [subReloadKey, setSubReloadKey] = useState(0);
  const [subCancelOpen, setSubCancelOpen] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [crDrafts, setCrDrafts] = useState<Record<string, string>>({});
  const [crSavingId, setCrSavingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); return; }
      try {
        const mine = await getMyTrainees();
        if (cancelled) return;
        setTrainees(Array.isArray(mine) ? mine : []);
        // Deep-link support: /coach/dashboard/check-ins?traineeId=<id> (from
        // the coach home "view trainee" button) pre-selects that trainee.
        const linkedId = new URLSearchParams(window.location.search).get('traineeId');
        if (linkedId && (Array.isArray(mine) ? mine : []).some((t) => t.id === linkedId)) {
          setFilter(linkedId);
        }
        // Check-ins are per-trainee on the API (GET /check-ins?traineeId=), so
        // fetch each trainee's list and merge them newest-first.
        const lists = await Promise.all(
          (Array.isArray(mine) ? mine : []).map(async (t) => {
            try {
              const rows = await getTraineeCheckIns(t.id);
              return (Array.isArray(rows) ? rows : []).map((c) => ({
                ...c,
                photos: Array.isArray(c.photos) ? c.photos : [],
                traineeName: t.fullName,
                traineeAvatar: t.avatarUrl,
              }));
            } catch { return [] as ReviewCheckIn[]; }
          })
        );
        if (cancelled) return;
        const merged = lists.flat().sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
        setCheckIns(merged);
        setExpanded(Object.fromEntries(merged.map((c) => [c.id, !c.coachFeedback])));
        setDrafts(Object.fromEntries(merged.map((c) => [c.id, c.coachFeedback || ''])));
        setFromApi(true);
      } catch { /* API unreachable / not a coach — honest empty state below */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(
    () => (filter === 'all' ? checkIns : checkIns.filter((c) => c.traineeId === filter)),
    [checkIns, filter]
  );
  const pendingCount = checkIns.filter((c) => !c.coachFeedback).length;

  const selectedTrainee = useMemo(
    () => trainees.find((t) => t.id === filter),
    [trainees, filter]
  );

  // FIX 6: plans of the selected trainee — loaded only when a single trainee
  // is picked. Edit deep-links into the builders (?edit=); delete uses the
  // same endpoints + confirmation the builders use.
  useEffect(() => {
    if (!fromApi || filter === 'all') { setTraineeWorkoutPlans([]); setTraineeNutritionPlans([]); return; }
    let cancelled = false;
    setPlansLoading(true);
    (async () => {
      try {
        const [w, n] = await Promise.all([
          api.get<any>(`/workout-plans?traineeId=${filter}`),
          api.get<any>(`/nutrition-plans?traineeId=${filter}`),
        ]);
        if (cancelled) return;
        setTraineeWorkoutPlans(Array.isArray(w) ? w : w?.items || []);
        setTraineeNutritionPlans(Array.isArray(n) ? n : n?.items || []);
      } catch {
        if (!cancelled) { setTraineeWorkoutPlans([]); setTraineeNutritionPlans([]); }
      } finally {
        if (!cancelled) setPlansLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fromApi, filter]);

  // Plan change requests of the selected trainee (same selection as the plans
  // section above) — the coach resolves them from here.
  useEffect(() => {
    if (!fromApi || filter === 'all') { setChangeRequests([]); return; }
    let cancelled = false;
    setCrLoading(true);
    (async () => {
      try {
        const data = await api.get<any>(`/plan-change-requests?traineeId=${filter}`);
        if (!cancelled) setChangeRequests(Array.isArray(data) ? data : data?.items || []);
      } catch {
        if (!cancelled) setChangeRequests([]);
      } finally {
        if (!cancelled) setCrLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fromApi, filter]);

  // Subscription of the selected trainee (current = ACTIVE, else PENDING,
  // else the latest) + my own id for the cancel-button gate.
  useEffect(() => {
    if (!fromApi || filter === 'all') { setTraineeSub(null); return; }
    let cancelled = false;
    setSubLoading(true);
    (async () => {
      try {
        const [data, me] = await Promise.all([
          api.get<any>(`/subscriptions?search=${filter}`),
          api.get<any>('/auth/me').catch(() => null),
        ]);
        if (cancelled) return;
        setMyId((me?.user || me)?.id ?? null);
        const items: any[] = Array.isArray(data) ? data : data?.items || [];
        const current = items.find((s) => s.status === 'ACTIVE') || items.find((s) => s.status === 'PENDING') || items[0] || null;
        setTraineeSub(current);
      } catch {
        if (!cancelled) setTraineeSub(null);
      } finally {
        if (!cancelled) setSubLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fromApi, filter, subReloadKey]);

  const handleResolveChangeRequest = async (id: string, status: 'DONE' | 'DISMISSED') => {
    setCrSavingId(id);
    try {
      const updated = await api.patch<any>(`/plan-change-requests/${id}`, {
        status,
        coachResponse: crDrafts[id]?.trim() || undefined,
      });
      setChangeRequests((prev) => prev.map((r) => (r.id === id ? { ...r, ...updated } : r)));
      toast.success(status === 'DONE' ? 'تم تنفيذ طلب التعديل' : 'تم رفض طلب التعديل');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث طلب التعديل');
    } finally {
      setCrSavingId(null);
    }
  };

  const handlePlanDelete = async () => {
    if (!planDeleteTarget) return;
    const { kind, id } = planDeleteTarget;
    try {
      await api.delete(kind === 'workout' ? `/workout-plans/${id}` : `/nutrition-plans/${id}`);
      if (kind === 'workout') setTraineeWorkoutPlans((prev) => prev.filter((p) => p.id !== id));
      else setTraineeNutritionPlans((prev) => prev.filter((p) => p.id !== id));
      toast.success(kind === 'workout' ? 'تم حذف البرنامج التدريبي' : 'تم حذف الخطة الغذائية');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الخطة');
    } finally {
      setPlanDeleteTarget(null);
    }
  };

  // Achievements of the selected trainee — loaded only when a single trainee
  // is picked (before this fix there was no UI anywhere to award one).
  useEffect(() => {
    if (!fromApi || filter === 'all') { setAchDefs([]); setEarnedMap({}); return; }
    let cancelled = false;
    setAchLoading(true);
    (async () => {
      try {
        const [defs, earned] = await Promise.all([getAchievements(), getTraineeAchievements(filter)]);
        if (cancelled) return;
        setAchDefs(Array.isArray(defs) ? defs : []);
        setEarnedMap(Object.fromEntries(
          (Array.isArray(earned) ? earned : []).map((e) => [e.achievementId, e.earnedAt])
        ));
      } catch {
        if (!cancelled) { setAchDefs([]); setEarnedMap({}); }
      } finally {
        if (!cancelled) setAchLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [filter, fromApi]);

  // Standalone photos of the selected trainee (starting/current set — photos
  // not attached to any check-in), so the review covers ALL his photos.
  useEffect(() => {
    if (!fromApi || filter === 'all') { setStandalonePhotos([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const list = await api.get<ProgressPhoto[]>(`/progress-photos?traineeId=${filter}`);
        if (!cancelled && Array.isArray(list)) {
          setStandalonePhotos(list.filter((p) => !p.checkInId));
        }
      } catch { if (!cancelled) setStandalonePhotos([]); }
    })();
    return () => { cancelled = true; };
  }, [filter, fromApi]);

  const handleAward = async (achievementId: string) => {
    if (filter === 'all') return;
    setAwardingId(achievementId);
    try {
      const row = await awardAchievement(achievementId, filter);
      setEarnedMap((prev) => ({ ...prev, [achievementId]: row?.earnedAt || new Date().toISOString() }));
      toast.success('تم منح الإنجاز للمتدرب بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر منح الإنجاز، حاول مرة أخرى');
    } finally {
      setAwardingId(null);
    }
  };

  const handleSendFeedback = async (checkIn: ReviewCheckIn) => {
    const text = (drafts[checkIn.id] || '').trim();
    if (!text) { toast.error('اكتب ردك أولاً قبل الإرسال'); return; }
    setSendingId(checkIn.id);
    try {
      const updated = await sendCheckInFeedback(checkIn.id, text);
      setCheckIns((prev) =>
        prev.map((c) => (c.id === checkIn.id ? { ...c, coachFeedback: updated?.coachFeedback ?? text } : c))
      );
      toast.success('تم إرسال ردك إلى المتدرب بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال الرد، حاول مرة أخرى');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <ClipboardCheck className="w-6 h-6 text-orange-500" />
            مراجعة المتدربين
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            راجع المتابعات الأسبوعية وصور التقدم لمتدربيك ورد عليهم من مكان واحد
          </p>
          {!loading && !fromApi && (
            <div className="mt-2">
              <Badge variant="warning" className="font-bold">تعذّر الاتصال بالخادم — لا تُعرض أي بيانات حالياً</Badge>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <div className="text-xl font-black text-foreground">{fromApi ? trainees.length : '—'}</div>
              <div className="text-xs text-muted-foreground">متدرب مرتبط بك</div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <div className="text-xl font-black text-foreground">{fromApi ? checkIns.length : '—'}</div>
              <div className="text-xs text-muted-foreground">إجمالي المتابعات</div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <div className="text-xl font-black text-foreground">{fromApi ? pendingCount : '—'}</div>
              <div className="text-xs text-muted-foreground">بانتظار المراجعة</div>
            </div>
          </div>
        </div>

        {loading && <ListSkeleton rows={4} />}

        {/* Trainee filter */}
        {fromApi && trainees.length > 0 && (
          <div className="flex items-center gap-3">
            <label htmlFor="trainee-filter" className="text-sm font-semibold text-foreground">تصفية حسب المتدرب:</label>
            <select
              id="trainee-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-11 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground"
            >
              <option value="all">كل المتدربين</option>
              {trainees.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}{t.dataCompleteness && !t.dataCompleteness.isComplete ? ' — بيانات ناقصة' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Achievements of the selected trainee — award from here */}
        {fromApi && filter !== 'all' && selectedTrainee && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <h2 className="font-black text-foreground">إنجازات {selectedTrainee.fullName}</h2>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 mb-4">
              امنح إنجازاً تقديراً لتقدم المتدرب — يظهر له فوراً في صفحة إنجازاته.
            </p>
            {achLoading ? (
              <ListSkeleton rows={3} />
            ) : achDefs.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد إنجازات معرّفة بعد.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {achDefs.map((a) => {
                  const earnedAt = earnedMap[a.id];
                  return (
                    <div key={a.id} className="border border-border rounded-xl p-4 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                          <Trophy className="w-4 h-4 text-amber-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-foreground text-sm">{a.title}</p>
                          <p className="text-xs text-muted-foreground">+{a.points} نقطة</p>
                        </div>
                      </div>
                      {a.description && <p className="text-xs text-muted-foreground">{a.description}</p>}
                      {earnedAt ? (
                        <Badge className="bg-green-500/[0.15] text-green-600 dark:text-green-400 border border-green-500/30 font-semibold self-start">
                          <CheckCircle2 className="w-3.5 h-3.5 ml-1" /> مُمنوح · {formatDate(earnedAt)}
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleAward(a.id)}
                          disabled={awardingId === a.id}
                          className="bg-amber-500 hover:bg-amber-600 text-white rounded-lg self-start"
                        >
                          {awardingId === a.id ? 'جاري المنح...' : 'منح الإنجاز'}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Incomplete-data flag for the selected trainee (spec item 7) */}
        {fromApi && filter !== 'all' && selectedTrainee?.dataCompleteness && !selectedTrainee.dataCompleteness.isComplete && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4">
            <p className="text-sm font-bold text-foreground">
              بيانات ناقصة — {selectedTrainee.fullName} أكمل {selectedTrainee.dataCompleteness.percent}% فقط من بياناته
              {selectedTrainee.dataCompleteness.pledged && <span className="text-muted-foreground font-medium"> (تعهد بإكمال الباقي لاحقاً)</span>}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              الناقص: {[...selectedTrainee.dataCompleteness.missingEssential, ...selectedTrainee.dataCompleteness.missingOther]
                .map((f) => FIELD_LABELS[f] || f).join('، ') || '—'}
            </p>
          </div>
        )}

        {/* FIX 6: the selected trainee's plans — coach edit/delete from here.
            Edit opens the plan in its builder (?edit= deep-link); delete is
            confirmed and removes only the plan (subscriptions/payments are
            never touched), leaving the trainee's pages in their empty state. */}
        {fromApi && filter !== 'all' && selectedTrainee && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-orange-500" />
              <h2 className="font-black text-foreground">خطط {selectedTrainee.fullName}</h2>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 mb-4">
              البرامج التدريبية والخطط الغذائية المسندة لهذا المتدرب — عدّلها أو احذفها من هنا مباشرة.
            </p>
            {plansLoading ? (
              <ListSkeleton rows={3} />
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="font-bold text-foreground text-sm mb-2 flex items-center gap-1.5">
                    <Dumbbell className="w-4 h-4 text-orange-500" /> البرامج التدريبية
                  </p>
                  {traineeWorkoutPlans.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      لا توجد برامج تدريبية لهذا المتدرب بعد —{' '}
                      <button type="button" className="text-orange-500 font-semibold" onClick={() => router.push('/coach/dashboard/training-programs')}>
                        إنشاء برنامج
                      </button>
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {traineeWorkoutPlans.map((p) => (
                        <div key={p.id} className="flex items-center gap-2 border border-border rounded-xl p-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-foreground text-sm truncate">{p.title || 'بدون عنوان'}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {Array.isArray(p.days) ? `${p.days.length} أيام` : ''}{p.status ? ` · ${p.status === 'ACTIVE' ? 'نشط' : p.status}` : ''}
                            </p>
                          </div>
                          <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs shrink-0" onClick={() => router.push(`/coach/dashboard/training-programs?edit=${p.id}`)}>
                            <Pencil className="w-3.5 h-3.5 ml-1" /> تعديل
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs shrink-0 text-destructive border-red-200 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10" onClick={() => setPlanDeleteTarget({ kind: 'workout', id: p.id, title: p.title || '' })}>
                            <Trash2 className="w-3.5 h-3.5 ml-1" /> حذف
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-bold text-foreground text-sm mb-2 flex items-center gap-1.5">
                    <Utensils className="w-4 h-4 text-orange-500" /> الخطط الغذائية
                  </p>
                  {traineeNutritionPlans.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      لا توجد خطط غذائية لهذا المتدرب بعد —{' '}
                      <button type="button" className="text-orange-500 font-semibold" onClick={() => router.push('/coach/dashboard/nutrition-plans')}>
                        إنشاء خطة
                      </button>
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {traineeNutritionPlans.map((p) => (
                        <div key={p.id} className="flex items-center gap-2 border border-border rounded-xl p-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-foreground text-sm truncate">{p.title || 'بدون عنوان'}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {p.calories ? `${p.calories} سعرة` : ''}{p.status ? ` · ${p.status === 'ACTIVE' ? 'نشطة' : p.status}` : ''}
                            </p>
                          </div>
                          <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs shrink-0" onClick={() => router.push(`/coach/dashboard/nutrition-plans?edit=${p.id}`)}>
                            <Pencil className="w-3.5 h-3.5 ml-1" /> تعديل
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs shrink-0 text-destructive border-red-200 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10" onClick={() => setPlanDeleteTarget({ kind: 'nutrition', id: p.id, title: p.title || '' })}>
                            <Trash2 className="w-3.5 h-3.5 ml-1" /> حذف
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Subscription of the selected trainee («اشتراك المتدرب») — its
            state, its cancellation record when cancelled, and the coach's
            own cancel action (reason mandatory, recorded on the sub). */}
        {fromApi && filter !== 'all' && selectedTrainee && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-orange-500" />
              <h2 className="font-black text-foreground">اشتراك {selectedTrainee.fullName}</h2>
              {traineeSub && (
                <Badge className={
                  traineeSub.status === 'ACTIVE'
                    ? 'bg-green-500/[0.15] text-green-600 dark:text-green-400 border-none text-xs'
                    : traineeSub.status === 'PENDING'
                      ? 'bg-amber-500/[0.15] text-amber-600 dark:text-amber-400 border-none text-xs'
                      : 'bg-red-500/[0.15] text-red-600 dark:text-red-400 border-none text-xs'
                }>
                  {traineeSub.status === 'ACTIVE' ? 'نشط' : traineeSub.status === 'PENDING' ? 'قيد التفعيل' : traineeSub.status === 'CANCELLED' ? 'ملغي' : 'منتهي'}
                </Badge>
              )}
            </div>
            {subLoading ? (
              <ListSkeleton rows={3} />
            ) : !traineeSub ? (
              <p className="text-sm text-muted-foreground mt-3">لا يوجد اشتراك مسجل لهذا المتدرب.</p>
            ) : (
              <div className="mt-3 space-y-1.5 text-sm">
                <p className="font-semibold text-foreground">
                  {traineeSub.package?.name || 'باقة'}
                  {traineeSub.coach?.fullName ? <span className="text-muted-foreground font-normal"> · المدرب: {traineeSub.coach.fullName}</span> : null}
                </p>
                {traineeSub.startDate && (
                  <p className="text-xs text-muted-foreground">
                    من {formatShortDate(traineeSub.startDate)}
                    {(traineeSub.endDate || traineeSub.cancelledAt) ? ` إلى ${formatShortDate(traineeSub.endDate || traineeSub.cancelledAt)}` : ''}
                  </p>
                )}
                {traineeSub.status === 'CANCELLED' && traineeSub.cancelledByRole && (
                  <p className="text-xs text-muted-foreground">
                    أُلغي بواسطة: {cancelledByLabel(traineeSub)}
                    {traineeSub.cancelledAt ? ` · ${formatShortDate(traineeSub.cancelledAt)}` : ''}
                  </p>
                )}
                {traineeSub.status === 'CANCELLED' && traineeSub.cancellationReason && (
                  <p className="text-xs text-foreground">سبب الإلغاء: {traineeSub.cancellationReason}</p>
                )}
                {(traineeSub.status === 'ACTIVE' || traineeSub.status === 'PENDING') && traineeSub.coachId && traineeSub.coachId === myId && (
                  <div className="pt-2">
                    <Button size="sm" variant="outline" className="rounded-xl text-red-500 border-red-200 hover:bg-red-50" onClick={() => setSubCancelOpen(true)}>
                      إلغاء الاشتراك
                    </Button>
                  </div>
                )}
              </div>
            )}
            <CancelSubscriptionDialog
              open={subCancelOpen}
              onOpenChange={setSubCancelOpen}
              subscriptionId={traineeSub?.id ?? null}
              packageName={traineeSub?.package?.name}
              onCancelled={() => setSubReloadKey((k) => k + 1)}
            />
          </div>
        )}

        {/* Plan change requests («طلبات التعديل») of the selected trainee —
            the coach marks each as done or dismisses it, with an optional
            note the trainee sees. Resolution also notifies the trainee. */}
        {fromApi && filter !== 'all' && selectedTrainee && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-orange-500" />
              <h2 className="font-black text-foreground">طلبات تعديل {selectedTrainee.fullName}</h2>
              {changeRequests.filter((r) => r.status === 'PENDING').length > 0 && (
                <Badge className="bg-red-500/[0.15] text-red-600 dark:text-red-400 border-none text-xs">
                  {changeRequests.filter((r) => r.status === 'PENDING').length} بانتظار الرد
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 mb-4">
              طلبات تعديل الخطط التي أرسلها هذا المتدرب — نفّذها أو ارفضها مع ملاحظة اختيارية تصله.
            </p>
            {crLoading ? (
              <ListSkeleton rows={3} />
            ) : changeRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد طلبات تعديل من هذا المتدرب بعد.</p>
            ) : (
              <div className="space-y-3">
                {changeRequests.map((r) => {
                  const meta = CHANGE_REQUEST_STATUS[r.status] || CHANGE_REQUEST_STATUS.PENDING;
                  return (
                    <div key={r.id} className="border border-border rounded-xl p-3 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          {r.planType === 'NUTRITION' ? (
                            <Utensils className="w-4 h-4 text-orange-500" />
                          ) : (
                            <Dumbbell className="w-4 h-4 text-orange-500" />
                          )}
                          {r.planTitle || (r.planType === 'NUTRITION' ? 'الخطة الغذائية' : 'البرنامج التدريبي')}
                        </span>
                        <Badge variant="outline" className={meta.className}>{meta.label}</Badge>
                        <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap">{r.message}</p>
                      {r.status === 'PENDING' ? (
                        <div className="space-y-2">
                          <Textarea
                            value={crDrafts[r.id] || ''}
                            onChange={(e) => setCrDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                            rows={2}
                            maxLength={1000}
                            placeholder="ملاحظة للمتدرب (اختياري)..."
                            className="rounded-xl resize-none text-sm"
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white rounded-lg h-8 text-xs"
                              disabled={crSavingId === r.id}
                              onClick={() => handleResolveChangeRequest(r.id, 'DONE')}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 ml-1" /> تم التنفيذ
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-lg h-8 text-xs text-destructive border-red-200 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
                              disabled={crSavingId === r.id}
                              onClick={() => handleResolveChangeRequest(r.id, 'DISMISSED')}
                            >
                              <XCircle className="w-3.5 h-3.5 ml-1" /> رفض
                            </Button>
                          </div>
                        </div>
                      ) : r.coachResponse ? (
                        <p className="text-xs text-muted-foreground">ردك: {r.coachResponse}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <ConfirmDeleteDialog
          open={!!planDeleteTarget}
          title={planDeleteTarget?.kind === 'workout' ? 'حذف البرنامج التدريبي' : 'حذف الخطة الغذائية'}
          description={`هل أنت متأكد من حذف «${planDeleteTarget?.title || ''}»؟ ستختفي الخطة من صفحات المتدرب، ولا يمكن التراجع عن هذا الإجراء.`}
          onCancel={() => setPlanDeleteTarget(null)}
          onConfirm={handlePlanDelete}
        />

        {/* Standalone photos (starting/current set) of the selected trainee */}
        {fromApi && filter !== 'all' && standalonePhotos.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Camera className="w-5 h-5 text-orange-500" />
              <h2 className="font-black text-foreground">صور البداية / الحالية — {selectedTrainee?.fullName}</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">صور رفعها المتدرب خارج المتابعات الأسبوعية (أحدث صورة لكل زاوية تظهر في ملفه).</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {standalonePhotos.filter((p) => isRealUrl(p.url)).map((p) => (
                <figure key={p.id} className="border border-border rounded-xl overflow-hidden bg-secondary/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <LightboxImage src={p.url} alt={PHOTO_LABELS[p.type] || p.type} className="w-full aspect-square object-cover" />
                  <figcaption className="p-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">{PHOTO_LABELS[p.type] || p.type}</span>
                    <span className="text-muted-foreground">{formatDate(p.createdAt)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        {/* Honest empty states */}
        {fromApi && trainees.length === 0 && (
          <div className="bg-card border border-border rounded-2xl p-8 text-center">
            <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-bold text-foreground">لا يوجد متدربون مرتبطون بك بعد</p>
            <p className="text-sm text-muted-foreground mt-1">عند إسناد متدربين إليك ستظهر متابعاتهم الأسبوعية هنا.</p>
          </div>
        )}
        {fromApi && trainees.length > 0 && visible.length === 0 && (
          <div className="bg-card border border-border rounded-2xl p-8 text-center">
            <ClipboardCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-bold text-foreground">لا توجد متابعات بعد</p>
            <p className="text-sm text-muted-foreground mt-1">لم يرسل المتدربون المحددون أي متابعة أسبوعية حتى الآن.</p>
          </div>
        )}
        {!fromApi && !loading && (
          <div className="bg-card border border-border rounded-2xl p-8 text-center">
            <ClipboardCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-bold text-foreground">سجّل الدخول كمدرب لعرض متابعات متدربيك</p>
            <p className="text-sm text-muted-foreground mt-1">لا تُعرض أي بيانات تجريبية هنا — المتابعات والصور الحقيقية تظهر بعد الاتصال بالخادم.</p>
          </div>
        )}

        {/* Check-in cards */}
        <div className="space-y-4">
          {visible.map((checkIn) => {
            const reviewed = !!checkIn.coachFeedback;
            const isOpen = !!expanded[checkIn.id];
            const measurements = checkIn.measurements
              ? Object.entries(checkIn.measurements).filter(([, v]) => typeof v === 'number')
              : [];
            return (
              <div key={checkIn.id} className="bg-card border border-border rounded-2xl p-5">
                {/* Card header */}
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar className="h-11 w-11">
                    {isRealUrl(checkIn.traineeAvatar) && <AvatarImage src={checkIn.traineeAvatar} alt={checkIn.traineeName} />}
                    <AvatarFallback>{(checkIn.traineeName || 'م').slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-[140px]">
                    <p className="font-bold text-foreground">{checkIn.traineeName}</p>
                    <p className="text-xs text-muted-foreground">
                      الأسبوع {checkIn.weekNumber} · {formatDate(checkIn.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1.5 font-bold text-foreground">
                      <Scale className="w-4 h-4 text-orange-500" />
                      {checkIn.weight} كجم
                    </span>
                    {typeof checkIn.bodyFat === 'number' && (
                      <span className="text-muted-foreground">الدهون: <b className="text-foreground">{checkIn.bodyFat}%</b></span>
                    )}
                  </div>
                  {reviewed ? (
                    <Badge className="bg-green-500/[0.15] text-green-600 dark:text-green-400 border border-green-500/30 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 ml-1" /> تمت المراجعة
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-amber-400 text-amber-600 dark:text-amber-400 font-semibold">
                      <Clock className="w-3.5 h-3.5 ml-1" /> بانتظار المراجعة
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-lg"
                    onClick={() => setExpanded((prev) => ({ ...prev, [checkIn.id]: !prev[checkIn.id] }))}
                  >
                    {isOpen ? (<>إخفاء التفاصيل <ChevronUp className="w-4 h-4 mr-1" /></>) : (<>عرض التفاصيل <ChevronDown className="w-4 h-4 mr-1" /></>)}
                  </Button>
                </div>

                {isOpen && (
                  <div className="mt-5 space-y-4">
                    {/* Measurements */}
                    {measurements.length > 0 && (
                      <div className="p-4 bg-secondary/20 rounded-xl">
                        <p className="text-xs font-bold text-muted-foreground mb-3 flex items-center gap-1.5">
                          <Ruler className="w-4 h-4" /> القياسات (سم)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {measurements.map(([key, value]) => (
                            <div key={key} className="bg-card border border-border rounded-lg p-2.5 text-center">
                              <div className="text-xs text-muted-foreground mb-0.5">{MEASUREMENT_LABELS[key] || key}</div>
                              <div className="font-bold text-foreground">{value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Photos grouped by angle */}
                    <div className="p-4 bg-secondary/20 rounded-xl">
                      <p className="text-xs font-bold text-muted-foreground mb-3">📸 صور التقدم</p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {PHOTO_SLOTS.map((type) => {
                          const photos = (checkIn.photos || []).filter((p) => p.type === type && isRealUrl(p.url));
                          // The legacy SIDE slot only appears when such a photo actually exists.
                          if (type === 'SIDE' && photos.length === 0) return null;
                          return (
                            <div key={type}>
                              <div className="aspect-square bg-secondary rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed border-border">
                                {photos.length > 0 ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <LightboxImage src={photos[0].url} alt={PHOTO_TYPE_LABELS[type]} className="w-full h-full object-cover" />
                                ) : (
                                  <Camera className="w-5 h-5 text-muted-foreground" />
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground text-center mt-1.5 font-medium">
                                {PHOTO_TYPE_LABELS[type]}{photos.length > 1 ? ` (${photos.length})` : ''}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                      {(checkIn.photos || []).some((p) => isRealUrl(p.url)) && (
                        <p className="text-[11px] text-muted-foreground mt-2">
                          تُعرض أول صورة لكل زاوية؛ الصور الإضافية من نفس الزاوية مذكورة بعددها.
                        </p>
                      )}
                    </div>

                    {/* Trainee notes */}
                    {checkIn.notes && (
                      <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-4">
                        <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-2">📝 ملاحظات المتدرب</p>
                        <p className="text-sm text-blue-600 dark:text-blue-300">{checkIn.notes}</p>
                      </div>
                    )}

                    {/* Feedback box */}
                    <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-xl p-4">
                      <p className="text-xs font-bold text-green-700 dark:text-green-400 mb-2">💭 ردك على المتدرب</p>
                      {reviewed && (
                        <p className="text-sm text-green-600 dark:text-green-300 mb-3 whitespace-pre-wrap">{checkIn.coachFeedback}</p>
                      )}
                      <Textarea
                        value={drafts[checkIn.id] || ''}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [checkIn.id]: e.target.value }))}
                        placeholder="اكتب ملاحظاتك وتوجيهاتك للمتدرب حول متابعة هذا الأسبوع..."
                        rows={3}
                        className="bg-card mb-3"
                      />
                      <Button
                        onClick={() => handleSendFeedback(checkIn)}
                        disabled={sendingId === checkIn.id}
                        className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                      >
                        <Send className="w-4 h-4 ml-2" />
                        {sendingId === checkIn.id ? 'جاري الإرسال...' : reviewed ? 'تحديث الرد' : 'إرسال الرد'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </CoachLayout>
  );
}
