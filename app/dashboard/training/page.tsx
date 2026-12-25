'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { useCallback, useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { ListSkeleton } from '@/components/dashboard/skeletons';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn, formatShortDate } from '@/lib/utils';
import { ExportPdfButton, PlanPdfViewer, PlanPrintStyles, PrintPortal, WorkoutPlanPrintView } from '@/components/dashboard/plan-pdf';
import { PlanChangeRequestButton } from '@/components/dashboard/plan-change-request';
import {
  Dumbbell,
  Clock,
  RotateCcw,
  Video,
  AlertCircle,
  Plus,
} from 'lucide-react';

type ExRow = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes: string;
  video?: string;
  imageUrl?: string;
  muscleGroups: string[];
};

type DayRow = {
  name: string;
  focus: string;
  weekNumber: number;
  dayNumber: number;
  exercises: ExRow[];
};

function mapApiExercise(e: any, idx: number): ExRow {
  const groups = Array.isArray(e.muscleGroups)
    ? e.muscleGroups.map((g: any) => String(g))
    : typeof e.muscleGroups === 'string'
    ? [e.muscleGroups]
    : [];
  return {
    id: e.id ?? `ex-${idx}`,
    name: e.name || 'تمرين',
    sets: e.sets ?? 3,
    reps: String(e.reps ?? '10'),
    restSeconds: e.restSeconds ?? 0,
    notes: e.notes || '',
    video: e.videoUrl || e.libraryExercise?.videoUrl || undefined,
    // Fixes round 2a: fall back to the linked library exercise's image when
    // the plan exercise itself carries none (legacy plans). The backend also
    // resolves name-matched library images into imageUrl on read.
    imageUrl: e.imageUrl || e.libraryExercise?.imageStartUrl || undefined,
    muscleGroups: groups,
  };
}

/**
 * Index of "today's" day inside the plan's ordered days.
 * With a startDate: current week = weeks elapsed + 1, rotating through that
 * week's days. Without one: the first day. The label states the rule used.
 */
function pickTodayIndex(plan: any, days: DayRow[]): { index: number; label: string } {
  if (days.length === 0) return { index: 0, label: '' };
  if (plan?.startDate) {
    const start = new Date(plan.startDate);
    if (!isNaN(start.getTime())) {
      const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.max(0, Math.floor((today.getTime() - startDay.getTime()) / 86400000));
      const weekNumber = Math.floor(diffDays / 7) + 1;
      const weekIndexes = days
        .map((d, i) => ({ d, i }))
        .filter(({ d }) => d.weekNumber === weekNumber)
        .map(({ i }) => i);
      if (weekIndexes.length > 0) {
        return {
          index: weekIndexes[diffDays % weekIndexes.length],
          label: `يوم اليوم محسوب من تاريخ بدء الخطة — الأسبوع ${weekNumber}`,
        };
      }
      return { index: days.length - 1, label: 'آخر يوم في الخطة — تجاوزت أسابيع الخطة الحالية' };
    }
  }
  return { index: 0, label: 'أول يوم في الخطة' };
}

function ExerciseCard({ exercise }: { exercise: ExRow }) {
  return (
    <div className="rounded-2xl p-5 border bg-card border-border transition-all duration-200">
      {exercise.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <LightboxImage src={exercise.imageUrl} alt={exercise.name} className="w-full h-40 object-cover rounded-xl mb-4 border border-border" loading="lazy" />
      )}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3 flex-1">
          <Dumbbell className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-foreground">{exercise.name}</h4>
            <div className="flex items-center gap-4 mt-1 flex-wrap text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <RotateCcw className="w-3 h-3" />
                {exercise.sets} مجموعات × {exercise.reps}
              </span>
              {exercise.restSeconds > 0 && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  راحة {exercise.restSeconds} ثانية
                </span>
              )}
            </div>
          </div>
        </div>
        {exercise.video && (
          <a href={exercise.video} target="_blank" rel="noreferrer" aria-label="فيديو التمرين">
            <Button size="sm" variant="outline" className="rounded-lg h-8 w-8 p-0 text-xs">
              <Video className="w-3.5 h-3.5" />
            </Button>
          </a>
        )}
      </div>

      {exercise.muscleGroups.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {exercise.muscleGroups.map((group, i) => (
            <Badge key={i} variant="secondary" className="text-xs font-medium px-2 py-0.5">
              {group}
            </Badge>
          ))}
        </div>
      )}

      {exercise.notes && (
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-lg p-3">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">📝 ملاحظات</p>
          <p className="text-xs text-blue-600 dark:text-blue-300">{exercise.notes}</p>
        </div>
      )}
    </div>
  );
}

export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState('today');
  const [plan, setPlan] = useState<any | null>(null);
  const [days, setDays] = useState<DayRow[]>([]);
  const [selectedDay, setSelectedDay] = useState(0);
  const [todayLabel, setTodayLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Fixes round item 3 — same gating as the nutrition page: coach-directed
  // actions («طلب تعديل») are only offered to trainees with an ACTIVE
  // subscription AND an existing plan.
  const [hasActiveSub, setHasActiveSub] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/subscriptions');
        const list = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled) setHasActiveSub(list.some((s: any) => s.status === 'ACTIVE'));
      } catch { /* stays false — the action stays hidden */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    if (!tokenStore.access) { setLoading(false); setLoadError(true); return; }
    try {
      const data = await api.get<any[]>('/workout-plans');
      const plans = Array.isArray(data) ? data : [];
      const active = plans.find((p: any) => p.status === 'ACTIVE') || plans[0] || null;
      setPlan(active);
      if (active && Array.isArray(active.days)) {
        const mappedDays: DayRow[] = active.days.map((d: any) => ({
          name: d.name || `اليوم ${d.dayNumber ?? ''}`,
          focus: d.focus || '',
          weekNumber: d.weekNumber ?? 1,
          dayNumber: d.dayNumber ?? 0,
          exercises: (d.exercises || []).map((e: any, i: number) => mapApiExercise(e, i)),
        }));
        setDays(mappedDays);
        const pick = pickTodayIndex(active, mappedDays);
        setSelectedDay(pick.index);
        setTodayLabel(pick.label);
      } else {
        setDays([]);
        setSelectedDay(0);
        setTodayLabel('');
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => { if (!cancelled) await load(); })();
    return () => { cancelled = true; };
  }, [load, reloadKey]);

  const currentDay = days[Math.min(selectedDay, Math.max(0, days.length - 1))] || null;
  const totalExercises = days.reduce((sum, d) => sum + d.exercises.length, 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Dumbbell className="w-6 h-6 text-orange-500" />
              البرنامج التدريبي
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">برنامجك التدريبي الحالي والتمارين</p>
          </div>
          <div className="flex items-center gap-2">
            {plan && <ExportPdfButton className="rounded-xl h-10 print:hidden shrink-0" />}
            {plan && hasActiveSub && (
              <PlanChangeRequestButton
                planType="WORKOUT"
                planId={plan.id}
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl px-6 h-10 shadow-lg shadow-orange-500/25"
              />
            )}
          </div>
        </div>
        <PlanPrintStyles />
        {plan && (
          <PrintPortal>
            <WorkoutPlanPrintView
              plan={{
                title: plan.title || '',
                description: plan.description || '',
                coachName: plan.coach?.fullName || '',
                startDate: plan.startDate ? formatShortDate(plan.startDate) : '',
                daysPerWeek: plan.daysPerWeek ?? days.length,
              }}
              days={days}
            />
          </PrintPortal>
        )}

        {loading && !plan ? (
          <ListSkeleton rows={4} />
        ) : loadError ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
            <p className="font-bold text-foreground">تعذر تحميل برنامجك التدريبي من الخادم</p>
            <p className="text-sm text-muted-foreground">تحقق من اتصالك ثم حاول مرة أخرى</p>
            <Button onClick={() => setReloadKey((k) => k + 1)} variant="outline" className="rounded-xl">
              إعادة المحاولة
            </Button>
          </div>
        ) : !loading && !plan ? (
          <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center">
            <p className="font-bold text-foreground mb-1">لا توجد خطة تدريبية بعد</p>
            <p className="text-sm text-muted-foreground">لم يضف مدربك خطة تدريبية لحسابك حتى الآن — ستظهر هنا فور إضافتها.</p>
          </div>
        ) : plan ? (
          <div className="space-y-6">
            {plan.pdfUrl && <PlanPdfViewer pdfUrl={plan.pdfUrl} title="نسخة PDF من برنامجك التدريبي" />}
            {/* Program Info */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-1">{plan.title}</h2>
              {plan.coach?.fullName && (
                <p className="text-xs text-muted-foreground mb-4">من إعداد المدرب {plan.coach.fullName}</p>
              )}
              {plan.description && (
                <p className="text-sm text-muted-foreground mb-4">{plan.description}</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'تركيز اليوم المحدد', value: currentDay?.focus || '—', icon: '🎯' },
                  { label: 'أيام التدريب', value: `${plan.daysPerWeek ?? days.length} أيام/أسبوع`, icon: '📅' },
                  { label: 'إجمالي التمارين', value: `${totalExercises} تمرين`, icon: '💪' },
                  { label: 'تاريخ البدء', value: plan.startDate ? formatShortDate(plan.startDate) : '—', icon: '🚀' },
                ].map((item, i) => (
                  <div key={i} className="bg-secondary/30 rounded-xl p-4 text-center">
                    <div className="text-lg mb-2">{item.icon}</div>
                    <div className="text-xs text-muted-foreground mb-1">{item.label}</div>
                    <div className="font-bold text-foreground text-sm">{item.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 rounded-xl h-11 p-1 bg-secondary">
                <TabsTrigger value="today" className="rounded-lg font-semibold">
                  تمارين اليوم
                </TabsTrigger>
                <TabsTrigger value="week" className="rounded-lg font-semibold">
                  كل أيام الخطة
                </TabsTrigger>
              </TabsList>

              {/* Today's Workout */}
              <TabsContent value="today" className="space-y-6 mt-6">
                {currentDay ? (
                  <>
                    <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-2xl p-6">
                      <h2 className="text-xl font-black text-orange-700 dark:text-orange-400">
                        الأسبوع {currentDay.weekNumber} — {currentDay.name}
                        {currentDay.focus ? ` • ${currentDay.focus}` : ''}
                      </h2>
                      {todayLabel && <p className="text-xs text-muted-foreground mt-1">{todayLabel}</p>}
                      <p className="text-sm text-orange-600 dark:text-orange-300 font-medium mt-2">
                        {currentDay.exercises.length} تمرين في هذا اليوم
                      </p>
                      {days.length > 1 && (
                        <div className="flex flex-wrap gap-2 mt-4">
                          {days.map((d, i) => (
                            <button
                              key={i}
                              onClick={() => setSelectedDay(i)}
                              className={cn(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                                i === selectedDay
                                  ? 'bg-orange-500 text-white'
                                  : 'bg-card text-muted-foreground hover:text-foreground border border-border'
                              )}
                            >
                              أ{d.weekNumber} — {d.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-4">
                      {currentDay.exercises.map((exercise) => (
                        <ExerciseCard key={exercise.id} exercise={exercise} />
                      ))}
                      {currentDay.exercises.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-6">لا توجد تمارين مسجلة في هذا اليوم</p>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-6">خطتك التدريبية لا تحتوي على أيام بعد — سيضيفها مدربك قريباً</p>
                )}
              </TabsContent>

              {/* All plan days */}
              <TabsContent value="week" className="space-y-4 mt-6">
                {days.map((day, i) => (
                  <div
                    key={i}
                    onClick={() => { setSelectedDay(i); setActiveTab('today'); }}
                    className={cn(
                      'rounded-2xl p-5 border transition-all duration-200 cursor-pointer',
                      i === selectedDay
                        ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-500 ring-1 ring-orange-500/30'
                        : 'bg-card border-border'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className={cn('font-bold text-foreground', i === selectedDay && 'text-orange-600 dark:text-orange-400')}>
                          الأسبوع {day.weekNumber} — {day.name}
                        </h4>
                        {day.focus && <p className="text-xs text-muted-foreground">{day.focus}</p>}
                      </div>
                      <span className="text-sm font-bold text-foreground bg-secondary/50 px-3 py-1 rounded-lg">
                        {day.exercises.length} تمارين
                      </span>
                    </div>
                  </div>
                ))}
                {days.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">لا توجد أيام في الخطة بعد</p>
                )}
              </TabsContent>
            </Tabs>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
