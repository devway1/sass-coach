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
import { Send, ClipboardList, TrendingUp, Dumbbell, Utensils, CreditCard, Info } from 'lucide-react';

/**
 * Rule-based assistant: every answer is composed from the trainee's REAL
 * platform data (progress, workout plan, nutrition plan, subscription),
 * fetched from the API on mount. It is NOT an AI model and never invents
 * numbers — when data is missing or failed to load, it says so plainly.
 */

type Intent = 'progress' | 'workout' | 'nutrition' | 'subscription';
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
      const [prog, workout, nutrition, subs] = await Promise.allSettled([
        api.get<any>('/trainees/me/progress'),
        api.get<any[]>('/workout-plans'),
        api.get<any[]>('/nutrition-plans'),
        api.get<any>('/subscriptions'),
      ]);
      if (cancelled) return;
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
      'اسألني مثلاً:\n• إيه تقدمي؟\n• تمريني النهاردة إيه؟\n• أكل إيه النهاردة؟\n• اشتراكي وضعه إيه؟';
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
      if (active.startDate) lines.push(`• بدأ في: ${fmtDate(active.startDate)}`);
      if (active.endDate) {
        const daysLeft = Math.ceil((new Date(active.endDate).getTime() - Date.now()) / 86400000);
        lines.push(`• ينتهي في: ${fmtDate(active.endDate)}${daysLeft >= 0 ? ` — متبقي ${daysLeft} يوم` : ''}`);
      }
      return lines.join('\n');
    }
    const pending = subscriptions.find((s: any) => s.status === 'PENDING');
    if (pending) {
      return `⏳ لديك اشتراك قيد التفعيل${pending.package?.name ? ` في باقة «${pending.package.name}»` : ''} — بانتظار تأكيد الدفع من الإدارة، وسيصبح نشطاً فور التأكيد.`;
    }
    return 'لا يوجد اشتراك نشط أو قيد التفعيل مسجل لحسابك حالياً. يمكنك الاشتراك من صفحة الباقات.';
  };

  const answerFor = (intent: Intent): string => {
    switch (intent) {
      case 'progress': return answerProgress();
      case 'workout': return answerWorkout();
      case 'nutrition': return answerNutrition();
      case 'subscription': return answerSubscription();
    }
  };

  const detectIntent = (text: string): Intent | null => {
    const t = text.toLowerCase();
    if (/(اشتراك|باقة|باقتي|ينتهي|انتهاء|تجديد|الدفع)/.test(t)) return 'subscription';
    // Nutrition first: "برنامجي الغذائي" contains برنامج but is about food.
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
      ? answerFor(resolved)
      : 'أقدر أجاوبك فقط من بياناتك المسجلة في المنصة. جرّب تسألني:\n• إيه تقدمي؟\n• تمريني النهاردة إيه؟\n• أكل إيه النهاردة؟\n• اشتراكي وضعه إيه؟\nولأي سؤال آخر راسل مدربك من صفحة الرسائل.';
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
