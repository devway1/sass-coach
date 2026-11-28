'use client';

import { useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Dumbbell,
  CheckCircle2,
  Circle,
  Zap,
  Weight,
  TrendingUp,
  Clock,
  RotateCcw,
  Video,
  AlertCircle,
} from 'lucide-react';

const workoutPlan = {
  title: 'بناء العضلات - المستوى المتقدم',
  focus: 'صدر وظهر',
  daysPerWeek: 5,
  totalExercises: 25,
  startDate: '2026-05-01',
};

const todayWorkout = {
  day: 'الثلاثاء - يوم الصدر',
  exercises: [
    {
      id: 1,
      name: 'بنش برس - باربل',
      sets: 4,
      reps: '6-8',
      weight: 100,
      status: 'completed',
      notes: 'شعرت بضخ ممتاز، زيادة الوزن بـ 5 كيلو من المرة الماضية',
      video: 'https://example.com/bench-press.mp4',
      muscleGroups: ['صدر', 'ترايسيبس', 'أمام الكتف'],
      formTips: ['حافظ على الظهر منحني', 'أنزل الوزن للصدر', 'دفع كامل'],
    },
    {
      id: 2,
      name: 'كابل فلاي',
      sets: 3,
      reps: '10-12',
      weight: 40,
      status: 'completed',
      notes: 'ركز على التقطع في نهاية الحركة',
      video: 'https://example.com/cable-fly.mp4',
      muscleGroups: ['صدر وسط'],
      formTips: ['حافظ على ذراعك منحني طفيفاً', 'تقطع ممتد', 'ركز على الشد'],
    },
    {
      id: 3,
      name: 'دمبل برس',
      sets: 3,
      reps: '8-10',
      weight: 35,
      status: 'current',
      notes: '',
      video: 'https://example.com/dumbbell-press.mp4',
      muscleGroups: ['صدر', 'ترايسيبس'],
      formTips: ['نطاق حركة كامل', 'تحكم الوزن', 'تقارب في الأعلى'],
    },
    {
      id: 4,
      name: 'دمبل فلاي',
      sets: 3,
      reps: '10-12',
      weight: 22,
      status: 'pending',
      notes: '',
      video: 'https://example.com/dumbbell-fly.mp4',
      muscleGroups: ['صدر'],
      formTips: ['توسيع كامل', 'ذراعك منحني', 'استشعر التمدد'],
    },
    {
      id: 5,
      name: 'ديكلاين كرانش',
      sets: 3,
      reps: '12-15',
      weight: 'بدون أوزان',
      status: 'pending',
      notes: '',
      video: 'https://example.com/decline-crunch.mp4',
      muscleGroups: ['بطن'],
      formTips: ['انقبض في الأعلى', 'تحكم النزول', 'تكرارات مستمرة'],
    },
  ],
};

const weeklySchedule = [
  { day: 'السبت', focus: 'صدر', exercises: 5, completed: true },
  { day: 'الأحد', focus: 'ظهر', exercises: 5, completed: true },
  { day: 'الاثنين', focus: 'أرجل', exercises: 5, completed: true },
  { day: 'الثلاثاء', focus: 'صدر', exercises: 5, completed: false, isCurrent: true },
  { day: 'الأربعاء', focus: 'ظهر + بايسيبس', exercises: 6, completed: false },
  { day: 'الخميس', focus: 'راحة', exercises: 0, isRest: true },
  { day: 'الجمعة', focus: 'بدي كامل', exercises: 7, completed: false },
];

type ExRow = {
  id: string | number;
  name: string;
  sets: number;
  reps: string;
  weight: any;
  status: string;
  notes: string;
  video?: string;
  muscleGroups: string[];
  formTips?: string[];
};

type DayRow = { name: string; focus: string; exercises: ExRow[] };

type WeekRow = {
  day: string;
  focus: string;
  exercises: number;
  completed?: boolean;
  isCurrent?: boolean;
  isRest?: boolean;
  dayIndex?: number;
};

const fallbackDays: DayRow[] = [
  {
    name: todayWorkout.day,
    focus: workoutPlan.focus,
    exercises: todayWorkout.exercises.map((e: any) => ({ ...e })),
  },
];

function mapApiExercise(e: any, idx: number): ExRow {
  const groups = Array.isArray(e.muscleGroups)
    ? e.muscleGroups.map((g: any) => String(g))
    : typeof e.muscleGroups === 'string'
    ? [e.muscleGroups]
    : [];
  return {
    id: e.id ?? idx,
    name: e.name || 'تمرين',
    sets: e.sets ?? 3,
    reps: String(e.reps ?? '10'),
    weight: '',
    status: idx === 0 ? 'current' : 'pending',
    notes: e.notes || '',
    video: e.videoUrl || undefined,
    muscleGroups: groups,
    formTips: e.restSeconds ? [`استرح ${e.restSeconds} ثانية بين المجموعات`] : undefined,
  };
}

function ExerciseCard({ exercise }: any) {
  const isCompleted = exercise.status === 'completed';
  const isCurrent = exercise.status === 'current';

  return (
    <div
      className={cn(
        'rounded-2xl p-5 border transition-all duration-200',
        isCurrent
          ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-500 ring-1 ring-orange-500/30'
          : isCompleted
          ? 'bg-green-50/50 dark:bg-green-500/5 border-green-200 dark:border-green-500/20 opacity-75'
          : 'bg-card border-border'
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3 flex-1">
          {isCompleted ? (
            <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
          ) : isCurrent ? (
            <Zap className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
          ) : (
            <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0 mt-0.5" />
          )}
          <div>
            <h4 className={cn('font-bold text-foreground', isCurrent && 'text-orange-600 dark:text-orange-400')}>
              {exercise.name}
            </h4>
            <div className="flex items-center gap-4 mt-1 flex-wrap text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <RotateCcw className="w-3 h-3" />
                {exercise.sets} × {exercise.reps}
              </span>
              <span className="flex items-center gap-1">
                <Weight className="w-3 h-3" />
                {exercise.weight} {typeof exercise.weight === 'number' ? 'كجم' : ''}
              </span>
            </div>
          </div>
        </div>
        {exercise.video && (
          <Button size="sm" variant="outline" className="rounded-lg h-8 w-8 p-0 text-xs">
            <Video className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {/* Muscle Groups */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {exercise.muscleGroups.map((group: string, i: number) => (
          <Badge key={i} variant="secondary" className="text-xs font-medium px-2 py-0.5">
            {group}
          </Badge>
        ))}
      </div>

      {/* Form Tips */}
      {exercise.formTips && (
        <div className="bg-secondary/40 rounded-lg p-3 mb-3">
          <p className="text-xs font-semibold text-muted-foreground mb-2">💡 نصائح التنفيذ</p>
          <ul className="space-y-1">
            {exercise.formTips.map((tip: string, i: number) => (
              <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                <span className="text-orange-500 mt-0.5">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Notes */}
      {exercise.notes && (
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-lg p-3">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">📝 ملاحظاتك</p>
          <p className="text-xs text-blue-600 dark:text-blue-300">{exercise.notes}</p>
        </div>
      )}

      {/* Action Button */}
      {!isCompleted && (
        <Button
          onClick={() => toast.info('سجّل إتمام التمرين مع مدربك من صفحة الرسائل')}
          className={cn(
            'w-full mt-3 rounded-lg h-9 font-semibold text-sm',
            isCurrent
              ? 'bg-orange-500 hover:bg-orange-600 text-white'
              : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
          )}
        >
          {isCurrent ? (
            <>
              <CheckCircle2 className="w-4 h-4 ml-2" />
              سجّل الآن
            </>
          ) : (
            'قريباً'
          )}
        </Button>
      )}
    </div>
  );
}

export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState('today');
  const [planInfo, setPlanInfo] = useState(workoutPlan);
  const [days, setDays] = useState<DayRow[]>(fallbackDays);
  const [weekRows, setWeekRows] = useState<WeekRow[]>(weeklySchedule);
  const [selectedDay, setSelectedDay] = useState(0);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); return; }
      try {
        const data = await api.get<any[]>('/workout-plans');
        const plans = Array.isArray(data) ? data : [];
        const plan = plans.find((p: any) => p.status === 'ACTIVE' || p.isActive) || plans[0];
        if (!cancelled && plan && Array.isArray(plan.days) && plan.days.length > 0) {
          const mappedDays: DayRow[] = plan.days.map((d: any) => ({
            name: d.name || d.dayName || `اليوم ${d.dayNumber ?? ''}`,
            focus: d.focus || '',
            exercises: (d.exercises || []).map((e: any, i: number) => mapApiExercise(e, i)),
          }));
          setDays(mappedDays);
          setWeekRows(mappedDays.map((d, i) => ({
            day: d.name,
            focus: d.focus,
            exercises: d.exercises.length,
            isRest: d.exercises.length === 0,
            dayIndex: i,
          })));
          setPlanInfo({
            title: plan.title || workoutPlan.title,
            focus: mappedDays[0]?.focus || '',
            daysPerWeek: plan.daysPerWeek ?? mappedDays.length,
            totalExercises: mappedDays.reduce((sum, d) => sum + d.exercises.length, 0),
            startDate: plan.startDate ? String(plan.startDate).slice(0, 10) : '',
          });
          setSelectedDay(0);
          setFromApi(true);
        }
      } catch { /* not logged in / API down — demo data stays, labelled */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const currentDay = days[Math.min(selectedDay, days.length - 1)] || fallbackDays[0];
  const dayExercises = currentDay.exercises;
  const completedCount = dayExercises.filter((e: any) => e.status === 'completed').length;
  const totalCount = dayExercises.length || 1;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Dumbbell className="w-6 h-6 text-orange-500" />
              البرنامج التدريبي
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">برنامجك التدريبي الحالي والتمارين</p>
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
        </div>

        {/* Program Info */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-foreground mb-4">{planInfo.title}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'التركيز اليوم', value: currentDay.focus || planInfo.focus, icon: '🎯' },
              { label: 'أيام التدريب', value: `${planInfo.daysPerWeek} أيام/أسبوع`, icon: '📅' },
              { label: 'إجمالي التمارين', value: `${planInfo.totalExercises} تمرين`, icon: '💪' },
              { label: 'من', value: planInfo.startDate, icon: '🚀' },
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
              الجدول الأسبوعي
            </TabsTrigger>
          </TabsList>

          {/* Today's Workout */}
          <TabsContent value="today" className="space-y-6 mt-6">
            {/* Day Header */}
            <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-2xl p-6">
              <h2 className="text-xl font-black text-orange-700 dark:text-orange-400 mb-4">{currentDay.name}</h2>
              {/* Day selector (API plans) */}
              {fromApi && days.length > 1 && (
                <div className="flex flex-wrap gap-2 mb-4">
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
                      {d.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-orange-600 dark:text-orange-300 font-medium">تمارين متبقية</p>
                  <p className="text-2xl font-black text-orange-600 dark:text-orange-400">
                    {dayExercises.filter((e: any) => e.status !== 'completed').length} / {dayExercises.length}
                  </p>
                </div>
                <div className="w-32 h-32 relative">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" className="text-orange-200 dark:text-orange-500/20" />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeDasharray={`${(completedCount / totalCount) * 282.7} 282.7`}
                      className="text-orange-500 transition-all"
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-lg font-black text-orange-600 dark:text-orange-400">
                        {((completedCount / totalCount) * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Exercises List */}
            <div className="space-y-4">
              {dayExercises.map((exercise) => (
                <ExerciseCard key={exercise.id} exercise={exercise} />
              ))}
              {dayExercises.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">لا توجد تمارين في هذا اليوم — يوم راحة</p>
              )}
            </div>

            {/* Rest Reminder */}
            <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-2xl p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-green-700 dark:text-green-400">استرخ بعد انتهائك</h3>
                  <p className="text-sm text-green-600 dark:text-green-300 mt-1">
                    بعد انتهاء التمرين، تأكد من أخذ 5-10 دقائق للاسترخاء والاستشفاء. لا تنسَ تناول وجبتك بعد التمرين!
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Weekly Schedule */}
          <TabsContent value="week" className="space-y-4 mt-6">
            {weekRows.map((day, i) => {
              const isCurrent = fromApi ? day.dayIndex === selectedDay : day.isCurrent;
              return (
              <div
                key={i}
                onClick={() => {
                  if (day.dayIndex !== undefined) {
                    setSelectedDay(day.dayIndex);
                    setActiveTab('today');
                  }
                }}
                className={cn(
                  'rounded-2xl p-5 border transition-all duration-200',
                  day.dayIndex !== undefined && 'cursor-pointer',
                  isCurrent
                    ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-500 ring-1 ring-orange-500/30'
                    : day.completed
                    ? 'bg-green-50/50 dark:bg-green-500/5 border-green-200 dark:border-green-500/20'
                    : day.isRest
                    ? 'bg-secondary/30 border-border'
                    : 'bg-card border-border'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {day.isRest ? (
                      <div className="w-5 h-5 rounded-full bg-secondary flex items-center justify-center text-xs">😴</div>
                    ) : day.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    ) : isCurrent ? (
                      <Zap className="w-5 h-5 text-orange-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground/40" />
                    )}
                    <div>
                      <h4 className={cn('font-bold text-foreground', isCurrent && 'text-orange-600 dark:text-orange-400')}>
                        {day.day}
                      </h4>
                      {!day.isRest && (
                        <p className="text-xs text-muted-foreground">{day.focus}</p>
                      )}
                    </div>
                  </div>
                  {!day.isRest && (
                    <span className="text-sm font-bold text-foreground bg-secondary/50 px-3 py-1 rounded-lg">
                      {day.exercises} تمارين
                    </span>
                  )}
                </div>
              </div>
              );
            })}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
