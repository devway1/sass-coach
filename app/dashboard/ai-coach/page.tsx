'use client';

import { useEffect, useRef, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { useAuthStore } from '@/store';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { FIELD_LABELS } from '@/components/dashboard/trainee-data-form';
import { Send, ClipboardList, TrendingUp, Dumbbell, Utensils, CreditCard, Info, UserCheck, CalendarCheck, Trophy, Droplets, Calculator, HelpCircle } from 'lucide-react';

/**
 * Rule-based assistant: every answer is composed from the trainee's REAL
 * platform data (progress, workout plan, nutrition plan, subscription),
 * fetched from the API on mount. It is NOT an AI model and never invents
 * numbers — when data is missing or failed to load, it says so plainly.
 */

type Intent =
  | 'progress' | 'workout' | 'nutrition' | 'subscription'
  | 'completeness' | 'coach' | 'checkin' | 'achievements'
  | 'water_sleep' | 'calories' | 'howto';
type SourceStatus = 'loading' | 'ok' | 'error';

interface Message {
  id: number;
  type: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const QUICK_QUESTIONS: { intent: Intent; label: string; question: string; icon: any }[] = [
  { intent: 'progress', label: 'تقدمي', question: 'إيه تقدمي؟', icon: TrendingUp },
  { intent: 'workout', label: 'تمرين اليوم', question: 'تمريني النهاردة إيه؟', icon: Dumbbell },
  { intent: 'nutrition', label: 'أكل اليوم', question: 'أكل إيه النهاردة؟', icon: Utensils },
  { intent: 'subscription', label: 'اشتراكي', question: 'اشتراكي وضعه إيه؟', icon: CreditCard },
  { intent: 'checkin', label: 'المتابعة الأسبوعية', question: 'أقدر أسجل متابعة الأسبوع ده؟', icon: CalendarCheck },
  { intent: 'completeness', label: 'بياناتي الناقصة', question: 'إيه البيانات الناقصة عندي؟', icon: ClipboardList },
  { intent: 'achievements', label: 'إنجازاتي ونقاطي', question: 'نقاطي وإنجازاتي إيه؟', icon: Trophy },
  { intent: 'coach', label: 'مدربي', question: 'مين مدربي؟', icon: UserCheck },
  { intent: 'calories', label: 'سعراتي التقديرية', question: 'سعراتي المفروض تكون كام؟', icon: Calculator },
  { intent: 'water_sleep', label: 'المية والنوم', question: 'بشرب مية وبنام قد إيه؟', icon: Droplets },
  { intent: 'howto', label: 'إزاي أرفع صوري؟', question: 'إزاي أرفع صوري؟', icon: HelpCircle },
];

function nowTime(): string {
  return new Date().toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
}

function fmtDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Same "today's day" rule as the dashboard home: derive from plan startDate when possible. */
function pickTodayDay(plan: any): { day: any | null; label: string } {
  const days: any[] = Array.isArray(plan?.days) ? plan.days : [];
  if (days.length === 0) return { day: null, label: '' };
  if (plan.startDate) {
    const start = new Date(plan.startDate);
    if (!isNaN(start.getTime())) {
      const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.max(0, Math.floor((today.getTime() - startDay.getTime()) / 86400000));
      const weekNumber = Math.floor(diffDays / 7) + 1;
      const weekDays = days.filter((d: any) => (d.weekNumber ?? 1) === weekNumber);
      if (weekDays.length > 0) {
        return { day: weekDays[diffDays % weekDays.length], label: `الأسبوع ${weekNumber} من الخطة` };
      }
      return { day: days[days.length - 1], label: 'آخر يوم في الخطة' };
    }
  }
  return { day: days[0], label: 'أول يوم في الخطة' };
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.type === 'user';
  return (
    <div className={cn('flex gap-3', isUser ? 'flex-row-reverse' : 'flex-row')}>
      <Avatar className="h-8 w-8 shrink-0 mt-1">
        <AvatarFallback>{isUser ? 'أنت' : 'م'}</AvatarFallback>
      </Avatar>
      <div className={cn('max-w-md', isUser ? 'items-end' : 'items-start flex flex-col')}>
        <div
          className={cn(
            'px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-line',
            isUser
              ? 'bg-orange-500 text-white rounded-tr-none'
              : 'bg-secondary text-foreground rounded-tl-none'
          )}
        >
          {message.content}
        </div>
        <span className="text-xs text-muted-foreground mt-1">{message.timestamp}</span>
      </div>
    </div>
  );
}

export default function AICoachPage() {
  const user = useAuthStore((s) => s.user);
  const firstName = (user?.full_name || '').trim().split(/\s+/)[0] || '';

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingData, setLoadingData] = useState(true);

  const [progressData, setProgressData] = useState<any | null>(null);
  const [progressStatus, setProgressStatus] = useState<SourceStatus>('loading');
  const [workoutPlans, setWorkoutPlans] = useState<any[]>([]);
  const [workoutStatus, setWorkoutStatus] = useState<SourceStatus>('loading');
  const [nutritionPlans, setNutritionPlans] = useState<any[]>([]);
  const [nutritionStatus, setNutritionStatus] = useState<SourceStatus>('loading');
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SourceStatus>('loading');
  const [completeness, setCompleteness] = useState<any | null>(null);
  const [eligibility, setEligibility] = useState<any | null>(null);
  const [achievementsMine, setAchievementsMine] = useState<any | null>(null);
  const [coachesList, setCoachesList] = useState<any[]>([]);

  const greetedRef = useRef(false);
  const idRef = useRef(0);
  const nextId = () => ++idRef.current;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) {
        if (!cancelled) {
          setProgressStatus('error');
          setWorkoutStatus('error');
          setNutritionStatus('error');
          setSubscriptionStatus('error');
          setLoadingData(false);
        }
        return;
      }
      const [prog, workout, nutrition, subs, comp, elig, ach, coaches] = await Promise.allSettled([
        api.get<any>('/trainees/me/progress'),
        api.get<any[]>('/workout-plans'),
        api.get<any[]>('/nutrition-plans'),
        api.get<any>('/subscriptions'),
        api.get<any>('/trainees/me/completeness'),
        api.get<any>('/check-ins/eligibility'),
        api.get<any>('/achievements/mine'),
        api.get<any[]>('/coaches', { auth: false }),
      ]);
      if (cancelled) return;
      if (comp.status === 'fulfilled') setCompleteness(comp.value);
      if (elig.status === 'fulfilled') setEligibility(elig.value);
      if (ach.status === 'fulfilled') setAchievementsMine(ach.value);
      if (coaches.status === 'fulfilled' && Array.isArray(coaches.value)) setCoachesList(coaches.value);
      if (prog.status === 'fulfilled') { setProgressData(prog.value); setProgressStatus('ok'); } else setProgressStatus('error');
      if (workout.status === 'fulfilled' && Array.isArray(workout.value)) { setWorkoutPlans(workout.value); setWorkoutStatus('ok'); } else setWorkoutStatus('error');
      if (nutrition.status === 'fulfilled' && Array.isArray(nutrition.value)) { setNutritionPlans(nutrition.value); setNutritionStatus('ok'); } else setNutritionStatus('error');
      if (subs.status === 'fulfilled') {
        setSubscriptions(Array.isArray(subs.value) ? subs.value : subs.value?.items || []);
        setSubscriptionStatus('ok');
      } else setSubscriptionStatus('error');
      setLoadingData(false);
    })();
    return () => { cancelled = true; };
  }, []);

  // Seed the greeting once data loading finished (uses the real first name).
  useEffect(() => {
    if (loadingData || greetedRef.current) return;
    greetedRef.current = true;
    const greeting =
      `مرحباً${firstName ? ` ${firstName}` : ''}! 👋\n` +
      'أنا مساعد بسيط داخل المنصة — أجيبك من بياناتك الحقيقية المسجلة: تقدم وزنك، خطتك التدريبية، خطتك الغذائية، وحالة اشتراكك.\n' +
      'لست نموذج ذكاء اصطناعي، ولا أقدّم نصائح طبية أو تدريبية متخصصة — لذلك راسل مدربك من صفحة الرسائل.\n\n' +
      'اسألني مثلاً:\n• إيه تقدمي؟\n• تمريني النهاردة إيه؟\n• أكل إيه النهاردة؟\n• اشتراكي وضعه إيه؟\n• أقدر أسجل متابعة الأسبوع ده؟\n• إيه البيانات الناقصة عندي؟\n• نقاطي وإنجازاتي إيه؟\n• مين مدربي؟\n• إزاي أرفع صوري؟';
    setMessages([{ id: nextId(), type: 'assistant', content: greeting, timestamp: nowTime() }]);
  }, [loadingData, firstName]);

  const answerProgress = (): string => {
    if (progressStatus === 'error') return 'تعذر تحميل بيانات تقدمك من الخادم الآن — حاول مرة أخرى لاحقاً.';
    const summary = progressData?.summary;
    const profile = progressData?.profile;
    if (!summary || summary.checkInsCount === 0) {
      return 'لا توجد متابعات أسبوعية مسجلة لك بعد، لذلك لا توجد بيانات تقدم لعرضها. أضف أول متابعة من صفحة «التقدم والقياسات» وستظهر أرقامك هنا.';
    }
    const lines: string[] = ['📊 تقدمك حتى الآن:'];
    if (summary.startWeight != null) lines.push(`• وزن البداية: ${summary.startWeight} كجم`);
    if (summary.currentWeight != null) lines.push(`• وزنك الحالي: ${summary.currentWeight} كجم`);
    if (typeof summary.weightChange === 'number' && summary.weightChange !== 0) {
      lines.push(summary.weightChange < 0
        ? `• خسرت ${Math.abs(summary.weightChange).toFixed(1)} كجم منذ أول متابعة`
        : `• زدت ${summary.weightChange.toFixed(1)} كجم منذ أول متابعة`);
    }
    if (profile?.targetWeight != null && summary.currentWeight != null) {
      const remaining = summary.currentWeight - profile.targetWeight;
      lines.push(remaining > 0
        ? `• هدفك: ${profile.targetWeight} كجم — متبقي ${remaining.toFixed(1)} كجم`
        : `• هدفك: ${profile.targetWeight} كجم — وصلت إليه 🎉`);
    }
    lines.push(`• عدد المتابعات المسجلة: ${summary.checkInsCount}`);
    const series = progressData?.weightSeries;
    if (Array.isArray(series) && series.length > 0) {
      lines.push(`• آخر وزن مسجل بتاريخ ${fmtDate(series[series.length - 1].date)}`);
    }
    return lines.join('\n');
  };

  const answerWorkout = (): string => {
    if (workoutStatus === 'error') return 'تعذر تحميل خطتك التدريبية من الخادم الآن — حاول مرة أخرى لاحقاً.';
    const plan = workoutPlans.find((p: any) => p.status === 'ACTIVE') || workoutPlans[0];
    if (!plan) return 'لا توجد خطة تدريبية مخصصة لك بعد. بمجرد أن يضيف مدربك خطتك ستظهر تمارينك هنا.';
    const { day, label } = pickTodayDay(plan);
    if (!day) return `خطتك «${plan.title}» موجودة لكنها لا تحتوي على أيام تدريبية بعد.`;
    const exercises: any[] = Array.isArray(day.exercises) ? day.exercises : [];
    const lines: string[] = [
      `💪 تمرين اليوم من خطة «${plan.title}»:`,
      `• اليوم: ${day.name}${day.focus ? ` — ${day.focus}` : ''} (${label})`,
    ];
    if (exercises.length === 0) {
      lines.push('• هذا اليوم لا يحتوي على تمارين مسجلة في الخطة.');
    } else {
      exercises.forEach((ex: any) => {
        lines.push(`• ${ex.name} — ${ex.sets} × ${ex.reps}${ex.restSeconds ? ` (راحة ${ex.restSeconds} ث)` : ''}`);
      });
    }
    return lines.join('\n');
  };

  const answerNutrition = (): string => {
    if (nutritionStatus === 'error') return 'تعذر تحميل خطتك الغذائية من الخادم الآن — حاول مرة أخرى لاحقاً.';
    const plan = nutritionPlans.find((p: any) => p.status === 'ACTIVE') || nutritionPlans[0];
    if (!plan) return 'لا توجد خطة غذائية مخصصة لك بعد. بمجرد أن يضيف مدربك خطتك ستظهر وجباتك هنا.';
    const meals: any[] = Array.isArray(plan.meals) ? plan.meals : [];
    const lines: string[] = [
      `🍎 وجباتك من خطة «${plan.title}»:`,
      `• إجمالي اليوم: ${plan.totalCalories ?? 0} سعرة — بروتين ${plan.proteinG ?? 0}ج، كربوهيدرات ${plan.carbsG ?? 0}ج، دهون ${plan.fatsG ?? 0}ج`,
    ];
    if (meals.length === 0) {
      lines.push('• الخطة لا تحتوي على وجبات مسجلة بعد.');
    } else {
      meals.forEach((m: any) => {
        lines.push(`• ${m.name}${m.time ? ` (${m.time})` : ''} — ${m.calories ?? 0} سعرة`);
      });
    }
    return lines.join('\n');
  };

  const answerSubscription = (): string => {
    if (subscriptionStatus === 'error') return 'تعذر تحميل حالة اشتراكك من الخادم الآن — حاول مرة أخرى لاحقاً.';
    const active = subscriptions.find((s: any) => s.status === 'ACTIVE');
    if (active) {
      const lines: string[] = ['✅ لديك اشتراك نشط:'];
      if (active.package?.name) lines.push(`• الباقة: ${active.package.name}`);
      if (active.coach?.fullName) lines.push(`• مدربك: ${active.coach.fullName}`);
      if (active.startDate) lines.push(`• بدأ في: ${fmtDate(active.startDate)}`);
      if (active.endDate) {
        const daysLeft = Math.ceil((new Date(active.endDate).getTime() - Date.now()) / 86400000);
        lines.push(`• ينتهي في: ${fmtDate(active.endDate)}${daysLeft >= 0 ? ` — متبقي ${daysLeft} يوم` : ''}`);
        if (daysLeft >= 0 && daysLeft <= 7) lines.push('• قرب ينتهي — جدّد من صفحة «الاشتراك» عشان متابعاتك وخططك متقفش.');
      }
      return lines.join('\n');
    }
    const pending = subscriptions.find((s: any) => s.status === 'PENDING');
    if (pending) {
      return `⏳ لديك اشتراك قيد التفعيل${pending.package?.name ? ` في باقة «${pending.package.name}»` : ''} — بانتظار تأكيد الدفع من الإدارة، وسيصبح نشطاً فور التأكيد.`;
    }
    return 'لا يوجد اشتراك نشط أو قيد التفعيل مسجل لحسابك حالياً. يمكنك الاشتراك من صفحة الباقات.';
  };

  const answerCompleteness = (): string => {
    if (!completeness) return 'تعذر تحميل حالة اكتمال بياناتك الآن — حاول مرة أخرى لاحقاً.';
    if (completeness.isComplete) return '🎉 بياناتك مكتملة 100% — كل الحقول اللي مدربك محتاجها مسجلة.';
    const lines: string[] = [`📋 بياناتك مكتملة بنسبة ${completeness.percent}%:`];
    const ess: string[] = completeness.missingEssential || [];
    const oth: string[] = completeness.missingOther || [];
    if (ess.length) lines.push(`• ناقص أساسي (لازم): ${ess.map((f: string) => FIELD_LABELS[f] || f).join('، ')}`);
    if (oth.length) lines.push(`• ناقص إضافي: ${oth.map((f: string) => FIELD_LABELS[f] || f).join('، ')}`);
    if (completeness.pledged) lines.push('• أنت متعهد بإكمال الباقي لاحقاً — شكراً، ويفضل تكمله في أقرب وقت.');
    lines.push('تقدر تكملها من صفحة «الملف الشخصي» في أي وقت.');
    return lines.join('\n');
  };

  const answerCoach = (): string => {
    const profile = progressData?.profile;
    const coachId = profile?.coachId || subscriptions.find((s: any) => s.status === 'ACTIVE')?.coachId;
    if (!coachId) return 'لا يوجد مدرب معيّن لحسابك حالياً. عند الاشتراك في خطة تقدر تختار مدربك بنفسك من صفحة الاشتراك، وبعد تأكيد الدفع بيبقى مدربك الرسمي.';
    const coach = coachesList.find((c: any) => c.id === coachId);
    if (!coach) return 'مدربك معيّن لحسابك، لكن تعذر تحميل بياناته الآن.';
    const lines: string[] = [`👨‍🏫 مدربك: ${coach.fullName}`];
    const cp = coach.coachProfile;
    if (cp?.experienceYears != null) lines.push(`• خبرة: ${cp.experienceYears} سنة`);
    if (Array.isArray(cp?.specializations) && cp.specializations.length) lines.push(`• تخصصاته: ${cp.specializations.join('، ')}`);
    if (cp?.bio) lines.push(`• عنه: ${cp.bio}`);
    lines.push('تقدر تكلمه من صفحة «الرسائل» — لو لسه مدفعتش، المحادثة بتتفتح بعد تأكيد الاشتراك.');
    return lines.join('\n');
  };

  const answerCheckin = (): string => {
    if (!eligibility) return 'تعذر التحقق من حالة المتابعة الأسبوعية الآن — حاول مرة أخرى لاحقاً.';
    if (eligibility.allowed) return '✅ تقدر تسجل متابعة الأسبوع ده دلوقتي من صفحة «التقدم والقياسات» — سجل وزنك وقياساتك وارفع صورك الأربع، ومدربك هيشوفها فوراً.';
    if (eligibility.alreadyCheckedInThisWeek) return '📅 أنت سجلت متابعة الأسبوع ده بالفعل — أحسنت! المتابعة الجاية تتفتح مع بداية الأسبوع الجديد (الاثنين بتوقيت القاهرة).';
    if (!eligibility.hasActiveSubscription) return '🔒 تسجيل المتابعات يحتاج اشتراكاً نشطاً في خطة تشمل المتابعة الأسبوعية. اشترك من صفحة «الاشتراك» وبعد تأكيد الدفع هيتفتح لك التسجيل.';
    if (!eligibility.packageAllowsWeeklyFollowUp) return '🔒 خطتك الحالية لا تشمل المتابعة الأسبوعية. تقدر ترقّي خطتك من صفحة «الاشتراك» لخطة تشملها (الاحترافية أو النخبة).';
    return eligibility.reason || 'لا يمكنك تسجيل متابعة الآن.';
  };

  const answerAchievements = (): string => {
    if (!achievementsMine || !Array.isArray(achievementsMine.definitions)) {
      return 'تعذر تحميل إنجازاتك الآن — حاول مرة أخرى لاحقاً.';
    }
    const defs = achievementsMine.definitions;
    const earned = defs.filter((d: any) => d.earned);
    const lines: string[] = [`🏆 نقاطك: ${achievementsMine.totalPoints ?? 0} نقطة — حققت ${earned.length} من ${defs.length} إنجاز:`];
    earned.forEach((d: any) => lines.push(`• ✅ ${d.title} (+${d.points})`));
    const next = defs.find((d: any) => !d.earned && d.progress && !d.progress.met);
    if (next) {
      lines.push(`• الإنجاز الأقرب ليك: «${next.title}» — تقدمك ${next.progress.current} من ${next.progress.target} (+${next.points} نقطة عند إكماله)`);
    }
    if (earned.length === 0) lines.push('سجل أول متابعة أسبوعية وستبدأ الإنجازات تتحقق تلقائياً.');
    return lines.join('\n');
  };

  const answerWaterSleep = (): string => {
    const profile = progressData?.profile;
    if (!profile) return 'تعذر تحميل بيانات ملفك الآن — حاول مرة أخرى لاحقاً.';
    const lines: string[] = ['💧😴 عاداتك المسجلة في ملفك:'];
    lines.push(profile.waterIntake != null ? `• شرب الماء: ${profile.waterIntake} لتر يومياً` : '• شرب الماء: غير مسجل — أضفه من صفحة الملف الشخصي');
    lines.push(profile.sleepHours != null ? `• النوم: ${profile.sleepHours} ساعات يومياً` : '• النوم: غير مسجل — أضفه من صفحة الملف الشخصي');
    return lines.join('\n');
  };

  /** Mifflin–St Jeor estimate from the trainee's OWN recorded profile —
   *  always labelled as an estimate, never presented as a prescription. */
  const answerCalories = (): string => {
    const profile = progressData?.profile;
    if (!profile) return 'تعذر تحميل بيانات ملفك الآن — حاول مرة أخرى لاحقاً.';
    const { age, gender, currentWeight, height, activityLevel, goal } = profile;
    if (age == null || !gender || currentWeight == null || height == null) {
      return 'عشان أحسب لك تقدير سعرات أحتاج بيانات ناقصة في ملفك (العمر، النوع، الوزن الحالي، الطول). أكملها من صفحة «الملف الشخصي» واسألني تاني.';
    }
    const bmr = 10 * currentWeight + 6.25 * height - 5 * age + (gender === 'MALE' ? 5 : -161);
    const mult: Record<string, number> = { SEDENTARY: 1.2, LIGHT: 1.375, MODERATE: 1.55, ACTIVE: 1.725, VERY_ACTIVE: 1.9 };
    const tdee = bmr * (mult[activityLevel] || 1.55);
    let adj = 0;
    let adjLabel = 'للحفاظ على وزنك';
    if (goal === 'FAT_LOSS') { adj = -500; adjLabel = 'لنزول الدهون (عجز تقريبي 500 سعرة)'; }
    else if (goal === 'MUSCLE_GAIN') { adj = 300; adjLabel = 'لزيادة العضلات (فائض تقريبي 300 سعرة)'; }
    else if (goal === 'BODY_RECOMPOSITION') { adj = -200; adjLabel = 'لإعادة تشكيل الجسم (عجز خفيف)'; }
    const target = Math.max(1200, Math.round((tdee + adj) / 10) * 10);
    const lines: string[] = [
      `🧮 تقدير سعراتك (حساب تقريبي بمعادلة Mifflin–St Jeor من بياناتك المسجلة — ليس بديلاً عن خطة مدربك):`,
      `• احتياج الحفاظ (TDEE): حوالي ${Math.round(tdee)} سعرة`,
      `• هدفك المسجل يتطلب ${adjLabel}: حوالي ${target} سعرة يومياً`,
    ];
    const plan = nutritionPlans.find((p: any) => p.status === 'ACTIVE') || nutritionPlans[0];
    if (plan) lines.push(`• خطتك الغذائية الحالية من مدربك: ${plan.totalCalories ?? 0} سعرة — التزم بها هي الأساس.`);
    return lines.join('\n');
  };

  const answerHowto = (text: string): string => {
    const t = text.toLowerCase();
    if (/(صور|صوري|صورة)/.test(t)) {
      return '📸 لرفع صورك:\n• صور البداية: من صفحة «الملف الشخصي» قسم «صور البداية» — أربع زوايا (أمامي، جانبي أيمن، جانبي أيسر، خلفي).\n• صور المتابعة الأسبوعية: من صفحة «التقدم والقياسات» — الصور اللي بترفعها هناك بتتضاف لمتابعة الأسبوع الحالي تلقائياً ومدربك بيشوفها.';
    }
    if (/(أجدد|تجديد|اشترك|الاشتراك)/.test(t)) {
      return '💳 للاشتراك أو التجديد:\n1. افتح صفحة «الاشتراك» من القائمة.\n2. اختر الخطة والمدرب.\n3. حوّل قيمة الخطة على رقم فودافون كاش أو إنستا باي الظاهر لك في نفس الصفحة.\n4. ارفع صورة إثبات التحويل.\n5. الإدارة هتراجع وتفعّل اشتراكك — وهيصلك إشعار بالتأكيد أو سبب الرفض لو فيه مشكلة.';
    }
    if (/(أكلم|اكلم|مدرب|رسالة|رسائل|اتواصل)/.test(t)) {
      return '💬 للتواصل مع مدربك: افتح صفحة «الرسائل» من القائمة واكتب رسالتك. ملحوظة: المحادثة مع المدرب اللي اخترته بتتفتح بعد تأكيد دفع اشتراكك.';
    }
    if (/(بيانات|أكمل|اكمل|ملفي|الملف)/.test(t)) {
      return '📋 لإكمال بياناتك: افتح صفحة «الملف الشخصي» واملأ الحقول الناقصة ثم اضغط «حفظ البيانات». البيانات الأساسية (العمر، النوع، الوزن الحالي والهدف، الطول، الهدف، مستوى النشاط، والأسئلة الصحية) لازم تكتمل قبل الاشتراك.';
    }
    return 'أقدر أرشدك في: رفع الصور، الاشتراك والتجديد، التواصل مع مدربك، أو إكمال بياناتك. اسألني عن أي واحدة منهم، أو جرّب الأسئلة السريعة على الشمال.';
  };

  const answerFor = (intent: Intent, rawText = ''): string => {
    switch (intent) {
      case 'progress': return answerProgress();
      case 'workout': return answerWorkout();
      case 'nutrition': return answerNutrition();
      case 'subscription': return answerSubscription();
      case 'completeness': return answerCompleteness();
      case 'coach': return answerCoach();
      case 'checkin': return answerCheckin();
      case 'achievements': return answerAchievements();
      case 'water_sleep': return answerWaterSleep();
      case 'calories': return answerCalories();
      case 'howto': return answerHowto(rawText);
    }
  };

  const detectIntent = (text: string): Intent | null => {
    const t = text.toLowerCase();
    if (/(كيف|ازاي|إزاي|ارفع|أرفع|اجدد|أجدد|اكلم|أكلم)/.test(t)) return 'howto';
    if (/(ناقص|بياناتي|أكمل بيانات|اكتمال|ملفي ناقص)/.test(t)) return 'completeness';
    if (/(مدربي|مين المدرب|المدرب بتاعي)/.test(t)) return 'coach';
    if (/(متابعة|متابعتي|أسجل متابعة|اسجل متابعة|الأسبوع ده)/.test(t)) return 'checkin';
    if (/(إنجاز|انجاز|نقاطي|نقاط|إنجازاتي)/.test(t)) return 'achievements';
    if (/(مية|مياه|بشرب|نوم|بنام|ساعات نومي)/.test(t)) return 'water_sleep';
    if (/(سعراتي|المفروض آكل|المفروض اكل|احتياجي|كام سعرة)/.test(t)) return 'calories';
    if (/(اشتراك|باقة|باقتي|ينتهي|انتهاء|تجديد|الدفع)/.test(t)) return 'subscription';
    // Nutrition: "برنامجي الغذائي" contains برنامج but is about food.
    if (/(أكل|اكل|وجبة|وجبات|غذاء|غذائ|تغذية|سعرات|فطار|غداء|عشاء|إفطار|دايت|رجيم|نظام)/.test(t)) return 'nutrition';
    if (/(تمرين|تمارين|تدريب|برنامج|جلسة|جيم|عضلات|كارديو)/.test(t)) return 'workout';
    if (/(تقدم|تقدمي|وزن|وزني|خسرت|زدت|قياس|قياسات)/.test(t)) return 'progress';
    return null;
  };

  const ask = (questionText: string, intent?: Intent) => {
    const q = questionText.trim();
    if (!q) return;
    const resolved = intent ?? detectIntent(q);
    const answer = resolved
      ? answerFor(resolved, q)
      : 'أقدر أجاوبك فقط من بياناتك المسجلة في المنصة. جرّب تسألني:\n• إيه تقدمي؟\n• تمريني النهاردة إيه؟\n• أكل إيه النهاردة؟\n• اشتراكي وضعه إيه؟\n• أقدر أسجل متابعة الأسبوع ده؟\n• إيه البيانات الناقصة عندي؟\n• نقاطي وإنجازاتي إيه؟\n• مين مدربي؟\n• سعراتي المفروض تكون كام؟\n• إزاي أرفع صوري؟\nولأي سؤال آخر راسل مدربك من صفحة الرسائل.';
    setMessages((prev) => [
      ...prev,
      { id: nextId(), type: 'user', content: q, timestamp: nowTime() },
      { id: nextId(), type: 'assistant', content: answer, timestamp: nowTime() },
    ]);
  };

  const handleSend = () => {
    if (!newMessage.trim()) return;
    ask(newMessage);
    setNewMessage('');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-orange-500" />
            مساعد بياناتك
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            يجيب من خططك وبيانات تقدمك المسجلة في المنصة — ليس نموذج ذكاء اصطناعي
          </p>
          {loadingData && <div className="mt-2"><LoadingNote /></div>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[650px]">
          {/* Chat Window */}
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
            <div className="border-b border-border p-4 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold">
                  م
                </div>
                <div>
                  <h3 className="font-bold text-foreground">مساعد المنصة</h3>
                  <p className="text-xs text-muted-foreground">إجابات فورية من بياناتك الحقيقية المسجلة</p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {messages.length === 0 && !loadingData && (
                <p className="text-sm text-muted-foreground text-center py-8">اختر سؤالاً سريعاً أو اكتب سؤالك بالأسفل</p>
              )}
            </div>

            {/* Message Input */}
            <div className="border-t border-border p-4 bg-secondary/30">
              <div className="flex items-end gap-3">
                <Input
                  placeholder="اسأل عن تقدمك أو تمرينك أو وجباتك أو اشتراكك..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  className="rounded-xl"
                />
                <Button
                  onClick={handleSend}
                  disabled={!newMessage.trim()}
                  size="sm"
                  className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg h-9 w-9 p-0 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4 overflow-y-auto">
            <div className="space-y-3">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-orange-500" />
                أسئلة سريعة
              </h3>
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q.intent}
                  onClick={() => ask(q.question, q.intent)}
                  disabled={loadingData}
                  className="w-full text-right bg-card border border-border rounded-xl p-3 hover:border-orange-300 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-all duration-200 disabled:opacity-50"
                >
                  <div className="flex items-center gap-2">
                    <q.icon className="w-5 h-5 text-orange-500" />
                    <p className="font-medium text-sm text-foreground">{q.label}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{q.question}</p>
                </button>
              ))}
            </div>

            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-4">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm text-blue-700 dark:text-blue-400">كيف يعمل هذا المساعد؟</p>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-1 leading-relaxed">
                    يقرأ إجاباته مباشرة من بياناتك في المنصة: متابعات الوزن، الخطة التدريبية، الخطة الغذائية، والاشتراك.
                    إذا لم تكن البيانات موجودة أو تعذر تحميلها، سيخبرك بذلك صراحة بدلاً من اختراع أرقام.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
