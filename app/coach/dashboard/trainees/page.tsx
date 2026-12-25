'use client';

/**
 * Coach: «المتدربون» — the trainee DIRECTORY. One searchable, filterable
 * list of the coach's trainees with, per trainee: current subscription,
 * data completeness, and whether a workout / nutrition plan exists (and
 * its status), with one-click jumps into the right builder (open the
 * existing plan, or create one with the trainee preselected) and into
 * the trainee's full details page. Weekly reviews live on the check-ins
 * page — this page is the directory that leads everywhere.
 */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { ErrorBanner } from '@/components/dashboard/api-feedback';
import { CardGridSkeleton } from '@/components/dashboard/skeletons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
import {
  Users, Search, Dumbbell, Utensils, ClipboardCheck, Eye, Plus, AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

type PlanRef = { id: string; status: string } | null;
type TraineeRow = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  avatar?: string | null;
  dataCompleteness: number | { percent: number };
  traineeProfile?: { goal?: string | null } | null;
  currentSubscription: { id: string; status: string; packageName: string | null; endDate: string | null } | null;
  workoutPlan: PlanRef;
  nutritionPlan: PlanRef;
  lastCheckInAt: string | null;
};

const GOAL_LABELS: Record<string, string> = {
  MUSCLE_GAIN: 'بناء عضلات',
  FAT_LOSS: 'خسارة دهون',
  BODY_RECOMPOSITION: 'إعادة تشكيل الجسم',
  FITNESS: 'لياقة عامة',
  COMPETITION: 'منافسات',
};

const SUB_CHIP: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'اشتراك نشط', cls: 'bg-green-500/15 text-green-600 dark:text-green-400' },
  PENDING: { label: 'بانتظار التأكيد', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  EXPIRED: { label: 'اشتراك منتهي', cls: 'bg-secondary text-muted-foreground' },
  CANCELLED: { label: 'اشتراك ملغي', cls: 'bg-red-500/15 text-red-600 dark:text-red-400' },
};

const PLAN_BADGE: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'نشطة', cls: 'bg-green-500/15 text-green-600 dark:text-green-400' },
  DRAFT: { label: 'مسودة', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  ARCHIVED: { label: 'مؤرشفة', cls: 'bg-secondary text-muted-foreground' },
};

type FilterKey = 'all' | 'active' | 'no-sub' | 'complete' | 'no-workout' | 'no-nutrition' | 'incomplete-data';

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'الكل' },
  { key: 'active', label: 'اشتراك نشط' },
  { key: 'no-sub', label: 'بدون اشتراك نشط' },
  { key: 'complete', label: 'خطط كاملة' },
  { key: 'no-workout', label: 'ناقصه تمرين' },
  { key: 'no-nutrition', label: 'ناقصه تغذية' },
  { key: 'incomplete-data', label: 'بيانات ناقصة' },
];

// profileCompleteness() returns an object server-side; older cached
// shapes may carry a bare number — normalize to a percent.
const pctOf = (t: TraineeRow): number =>
  typeof t.dataCompleteness === 'number' ? t.dataCompleteness : t.dataCompleteness?.percent ?? 100;

function matches(t: TraineeRow, f: FilterKey): boolean {
  switch (f) {
    case 'active': return t.currentSubscription?.status === 'ACTIVE';
    case 'no-sub': return t.currentSubscription?.status !== 'ACTIVE';
    case 'complete': return !!t.workoutPlan && !!t.nutritionPlan;
    case 'no-workout': return !t.workoutPlan;
    case 'no-nutrition': return !t.nutritionPlan;
    case 'incomplete-data': return pctOf(t) < 100;
    default: return true;
  }
}

function PlanCell({
  title, icon, plan, createHref, editBase,
}: {
  title: string;
  icon: React.ReactNode;
  plan: PlanRef;
  createHref: string;
  editBase: string;
}) {
  const badge = plan ? PLAN_BADGE[plan.status] : null;
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/40 px-3 py-2">
      <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
        {icon}
        {title}
      </span>
      <span className="flex items-center gap-2">
        {badge ? (
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
        ) : (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-600 dark:text-red-400">لا توجد</span>
        )}
        {plan ? (
          <Link href={`${editBase}?edit=${plan.id}`}>
            <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs">
              <Eye className="w-3.5 h-3.5 ml-1" /> فتح
            </Button>
          </Link>
        ) : (
          <Link href={createHref}>
            <Button size="sm" className="h-7 rounded-lg text-xs bg-orange-600 hover:bg-orange-700 text-white">
              <Plus className="w-3.5 h-3.5 ml-1" /> إنشاء
            </Button>
          </Link>
        )}
      </span>
    </div>
  );
}

export default function CoachTraineesPage() {
  const [rows, setRows] = useState<TraineeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<any>('/coaches/me/trainees');
        setRows(Array.isArray(data) ? data : data?.items || []);
      } catch (e) {
        setLoadError(true);
        toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل المتدربين');
      } finally {
        setLoading(false);
      }
    })();
  }, [reloadKey]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((t) => {
      if (!matches(t, filter)) return false;
      if (!q) return true;
      return (
        (t.fullName || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        (t.phone || '').includes(q)
      );
    });
  }, [rows, search, filter]);

  return (
    <CoachLayout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <Users className="w-6 h-6 text-orange-500" />
            المتدربون
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            كل متدربيك في مكان واحد — اشتراكاتهم وخططهم وبياناتهم، ومن هنا توصل لأي متدرب وتفاصيله.
          </p>
        </div>

        {loadError && <ErrorBanner message="تعذر تحميل المتدربين من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={() => { setLoading(true); setLoadError(false); setReloadKey((k) => k + 1); }} />}

        <div className="flex gap-2 flex-wrap items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم أو البريد أو رقم الهاتف…"
              className="h-11 pr-9 rounded-xl"
            />
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                filter === f.key
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : 'border-border text-muted-foreground hover:text-foreground hover:border-orange-300'
              }`}
            >
              {f.label}
              {f.key !== 'all' && (
                <span className="mr-1 opacity-80">({rows.filter((t) => matches(t, f.key)).length})</span>
              )}
              {f.key === 'all' && <span className="mr-1 opacity-80">({rows.length})</span>}
            </button>
          ))}
        </div>

        {loading && <CardGridSkeleton count={6} />}

        {!loading && !loadError && visible.length === 0 && (
          <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center">
            <p className="font-bold text-foreground mb-1">{rows.length === 0 ? 'لا يوجد متدربون بعد' : 'لا توجد نتائج مطابقة'}</p>
            <p className="text-sm text-muted-foreground">
              {rows.length === 0
                ? 'سيظهر متدربوك هنا بمجرد أن يختارك متدرب في اشتراكه ويتم تأكيد الدفع.'
                : 'جرّب كلمة بحث أو فلتر آخر.'}
            </p>
          </div>
        )}

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((t) => {
            const sub = t.currentSubscription;
            const subChip = sub ? SUB_CHIP[sub.status] : null;
            const incomplete = pctOf(t) < 100;
            return (
              <div key={t.id} className="bg-card border border-border rounded-2xl p-4 space-y-3 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center font-black text-lg shrink-0 overflow-hidden">
                      {t.avatarUrl || t.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={(t.avatarUrl || t.avatar) as string} alt={t.fullName} className="w-full h-full object-cover" />
                      ) : (
                        (t.fullName || '؟').trim().charAt(0)
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-foreground truncate">{t.fullName}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {t.traineeProfile?.goal ? GOAL_LABELS[t.traineeProfile.goal] || t.traineeProfile.goal : 'بدون هدف محدد'}
                        {t.lastCheckInAt ? ` · آخر متابعة ${formatDate(t.lastCheckInAt)}` : ' · لا متابعات بعد'}
                      </p>
                    </div>
                  </div>
                  {incomplete && (
                    <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0" title={`اكتمال البيانات ${pctOf(t)}%`}>
                      <AlertTriangle className="w-3 h-3" />
                      بيانات ناقصة {pctOf(t)}%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {subChip ? (
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${subChip.cls}`}>
                      {sub?.packageName ? `${sub.packageName} — ` : ''}{subChip.label}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">لا يوجد اشتراك</span>
                  )}
                  {sub?.status === 'ACTIVE' && sub.endDate && (
                    <span className="text-[11px] text-muted-foreground">ينتهي {formatDate(sub.endDate)}</span>
                  )}
                </div>

                <div className="space-y-2">
                  <PlanCell
                    title="نظام التمرين"
                    icon={<Dumbbell className="w-4 h-4 text-orange-500" />}
                    plan={t.workoutPlan}
                    createHref={`/coach/dashboard/training-programs?trainee=${t.id}`}
                    editBase="/coach/dashboard/training-programs"
                  />
                  <PlanCell
                    title="نظام التغذية"
                    icon={<Utensils className="w-4 h-4 text-orange-500" />}
                    plan={t.nutritionPlan}
                    createHref={`/coach/dashboard/nutrition-plans?trainee=${t.id}`}
                    editBase="/coach/dashboard/nutrition-plans"
                  />
                </div>

                <div className="flex gap-2 mt-auto pt-1">
                  <Link href={`/coach/dashboard/trainees/${t.id}`} className="flex-1">
                    <Button variant="outline" className="w-full rounded-xl">التفاصيل</Button>
                  </Link>
                  <Link href={`/coach/dashboard/check-ins?traineeId=${t.id}`} className="flex-1">
                    <Button variant="outline" className="w-full rounded-xl">
                      <ClipboardCheck className="w-4 h-4 ml-1" />
                      المتابعات
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </CoachLayout>
  );
}
