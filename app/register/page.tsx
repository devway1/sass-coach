'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  Flame,
  User,
  Weight,
  Activity,
  Target,
  Heart,
  ChevronRight,
  ChevronLeft,
  Check,
  Camera,
  Dumbbell,
} from 'lucide-react';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { toast } from 'sonner';
import { api, ApiError, mapApiUser, tokenStore } from '@/lib/api';
import { useAuthStore } from '@/store';

const GOAL_MAP: Record<string, string> = {
  fat_loss: 'FAT_LOSS',
  muscle_gain: 'MUSCLE_GAIN',
  body_recomposition: 'BODY_RECOMPOSITION',
  fitness: 'FITNESS',
  competition: 'COMPETITION',
};
const ACTIVITY_MAP: Record<string, string> = {
  sedentary: 'SEDENTARY',
  light: 'LIGHT',
  moderate: 'MODERATE',
  active: 'ACTIVE',
  very_active: 'VERY_ACTIVE',
};
const num = (v?: string) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);

const steps = [
  { id: 1, title: 'البيانات الشخصية', icon: User },
  { id: 2, title: 'بيانات الجسم', icon: Weight },
  { id: 3, title: 'الحالة الصحية', icon: Heart },
  { id: 4, title: 'نمط الحياة', icon: Activity },
  { id: 5, title: 'التدريب', icon: Dumbbell },
  { id: 6, title: 'الهدف', icon: Target },
];

const goalOptions = [
  { value: 'fat_loss', label: 'حرق الدهون', desc: 'خسارة الوزن الزائد', emoji: '🔥' },
  { value: 'muscle_gain', label: 'زيادة العضلات', desc: 'بناء كتلة عضلية', emoji: '💪' },
  { value: 'body_recomposition', label: 'إعادة تشكيل الجسم', desc: 'حرق دهون + بناء عضل', emoji: '⚡' },
  { value: 'fitness', label: 'تحسين اللياقة', desc: 'صحة عامة أفضل', emoji: '🏃' },
  { value: 'competition', label: 'التحضير لبطولات', desc: 'للرياضيين المحترفين', emoji: '🏆' },
];

const activityOptions = [
  { value: 'sedentary', label: 'مستقر', desc: 'مكتبي - لا تمارس رياضة' },
  { value: 'light', label: 'خفيف', desc: '1-3 أيام/أسبوع' },
  { value: 'moderate', label: 'متوسط', desc: '3-5 أيام/أسبوع' },
  { value: 'active', label: 'نشيط', desc: '6-7 أيام/أسبوع' },
  { value: 'very_active', label: 'نشيط جداً', desc: 'تمارين مكثفة يومياً' },
];

const workplaceOptions = [
  { value: 'office', label: 'مكتبي' },
  { value: 'standing', label: 'وقوف' },
  { value: 'field', label: 'ميداني' },
  { value: 'home', label: 'من المنزل' },
];

interface FormData {
  // Step 1
  fullName: string;
  age: string;
  gender: string;
  phone: string;
  email: string;
  password: string;
  country: string;
  city: string;
  // Step 2
  currentWeight: string;
  targetWeight: string;
  height: string;
  bodyFat: string;
  // Step 3
  chronicDiseases: string;
  injuries: string;
  surgeries: string;
  medications: string;
  foodAllergies: string;
  // Step 4
  workplace: string;
  sleepHours: string;
  mealsCount: string;
  waterLiters: string;
  stressLevel: string;
  // Step 5
  currentlyTraining: boolean;
  trainingYears: string;
  trainingLocation: string;
  availableEquipment: string[];
  // Step 6
  goal: string;
  selectedPackage: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  // Owner settings (from /settings/public): registration may be closed, and
  // registration may answer with «requiresVerification» instead of a session.
  const [registrationClosed, setRegistrationClosed] = useState(false);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/settings/public', { auth: false });
        if (!cancelled && data?.registrationEnabled === false) setRegistrationClosed(true);
      } catch { /* if settings are unreachable, the API itself enforces the gate */ }
    })();
    return () => { cancelled = true; };
  }, []);
  const [formData, setFormData] = useState<Partial<FormData>>({
    gender: 'male',
    goal: 'fat_loss',
    workplace: 'office',
    trainingLocation: 'gym',
    currentlyTraining: false,
    availableEquipment: [],
  });

  const totalSteps = steps.length;
  const progress = ((currentStep - 1) / (totalSteps - 1)) * 100;

  const updateForm = (field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentStep < totalSteps) setCurrentStep((s) => s + 1);
  };
  const prevStep = () => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    if (!formData.email || !formData.password || !formData.fullName) {
      toast.error('يرجى استكمال البيانات الأساسية (الاسم، البريد الإلكتروني، كلمة المرور) من الخطوة الأولى');
      setCurrentStep(1);
      return;
    }
    if ((formData.password || '').length < 8) {
      toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      setCurrentStep(1);
      return;
    }
    setIsLoading(true);
    try {
      // Resolve the selected package slug (basic/pro/elite) to a real package id when the API is up.
      let packageId: string | undefined;
      if (formData.selectedPackage) {
        try {
          const pkgs = await api.get<any[]>('/packages', { auth: false });
          const match = Array.isArray(pkgs) ? pkgs.find((p) => p.slug === formData.selectedPackage) : null;
          if (match) packageId = match.id;
        } catch { /* package selection is optional — registration continues without it */ }
      }
      // The API issues tokens for the new account — log in immediately instead
      // of bouncing the user to the login page (QA 2026-11-30: registration
      // redirected to /auth/login even though the account was created).
      const result = await api.post<any>('/auth/register', {
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
        phone: formData.phone || undefined,
        age: num(formData.age),
        gender: formData.gender === 'female' ? 'FEMALE' : 'MALE',
        country: formData.country || undefined,
        city: formData.city || undefined,
        currentWeight: num(formData.currentWeight),
        targetWeight: num(formData.targetWeight),
        height: num(formData.height),
        bodyFatPercentage: num(formData.bodyFat),
        chronicDiseases: formData.chronicDiseases || undefined,
        injuries: formData.injuries || undefined,
        surgeries: formData.surgeries || undefined,
        medications: formData.medications || undefined,
        foodAllergies: formData.foodAllergies || undefined,
        workplace: formData.workplace || undefined,
        sleepHours: num(formData.sleepHours),
        mealsPerDay: num(formData.mealsCount),
        waterLiters: num(formData.waterLiters),
        stressLevel: formData.stressLevel || undefined,
        currentlyTraining: !!formData.currentlyTraining,
        trainingYears: num(formData.trainingYears),
        trainingLocation: formData.trainingLocation || undefined,
        availableEquipment: formData.availableEquipment || [],
        goal: formData.goal ? GOAL_MAP[formData.goal] : undefined,
        packageId,
      }, { auth: false });
      // Email-verification mode (owner setting): no session is issued — the
      // account activates only after the emailed link is clicked.
      if (result?.requiresVerification) {
        setVerificationSentTo(result.email || formData.email || '');
        return;
      }
      if (result?.accessToken) {
        tokenStore.set(result.accessToken, result.refreshToken);
        useAuthStore.getState().setTokens(result.accessToken, result.refreshToken);
      }
      if (result?.user) useAuthStore.getState().setUser(mapApiUser(result.user));
      toast.success(
        packageId
          ? 'تم إنشاء حسابك بنجاح! اشتراكك قيد التفعيل — بانتظار تأكيد الدفع من الإدارة'
          : 'تم إنشاء حسابك بنجاح! أهلاً بك في SASS-Coach'
      );
      // A coach chosen on the public coaches page (?coach=id) carries through
      // signup into the subscription wizard, preselected there.
      const coachParam = new URLSearchParams(window.location.search).get('coach');
      router.push(
        !packageId && coachParam
          ? `/dashboard/subscription?coach=${encodeURIComponent(coachParam)}`
          : '/dashboard',
      );
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'حدث خطأ أثناء إنشاء الحساب');
      } else {
        toast.error('تعذر الاتصال بالخادم، تأكد أن الخادم يعمل وحاول مجدداً');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container-custom">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Flame className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-foreground">SASS-Coach</span>
            </Link>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground hidden sm:block">
                الخطوة {currentStep} من {totalSteps}
              </span>
              <ThemeToggle />
            </div>
          </div>
          {/* Progress */}
          <div className="h-1 w-full bg-secondary rounded-none overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="container-custom py-10">
        <div className="max-w-2xl mx-auto">
          {registrationClosed ? (
            <div className="rounded-2xl border border-orange-200 bg-orange-50 dark:bg-orange-500/10 dark:border-orange-500/30 p-8 text-center space-y-3">
              <h2 className="text-xl font-black text-foreground">التسجيل مغلق حالياً</h2>
              <p className="text-muted-foreground">أوقفت إدارة المنصة استقبال حسابات جديدة مؤقتاً. إذا كان لديك حساب بالفعل يمكنك تسجيل الدخول.</p>
              <Link href="/auth/login" className="inline-block px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold">تسجيل الدخول</Link>
            </div>
          ) : verificationSentTo ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 dark:bg-green-500/10 dark:border-green-500/30 p-8 text-center space-y-3">
              <h2 className="text-xl font-black text-foreground">تم إنشاء حسابك — خطوة أخيرة!</h2>
              <p className="text-muted-foreground">أرسلنا رابط تأكيد إلى <span className="font-bold text-foreground" dir="ltr">{verificationSentTo}</span>. افتح بريدك واضغط الرابط خلال 24 ساعة لتفعيل الحساب، ثم سجّل دخولك.</p>
              <Link href="/auth/login" className="inline-block px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold">الذهاب لتسجيل الدخول</Link>
            </div>
          ) : (
          <>
          {/* Step Indicators */}
          <div className="mb-8 flex items-center justify-center gap-1 px-1 pb-2 sm:gap-2">
            {steps.map((step) => (
              <div key={step.id} className="flex items-center">
                <button
                  onClick={() => step.id < currentStep && setCurrentStep(step.id)}
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-all duration-200 sm:h-9 sm:w-9',
                    step.id === currentStep
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 scale-110'
                      : step.id < currentStep
                      ? 'bg-green-500 text-white cursor-pointer'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {step.id < currentStep ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <step.icon className="w-4 h-4" />
                  )}
                </button>
                {step.id < steps.length && (
                  <div
                    className={cn(
                      'mx-0.5 h-0.5 w-3 rounded transition-all duration-300 sm:mx-1 sm:w-10',
                      step.id < currentStep ? 'bg-green-500' : 'bg-border'
                    )}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step Title */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-foreground">
              {steps[currentStep - 1].title}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              الخطوة {currentStep} من {totalSteps}
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-card border border-border rounded-3xl p-8 shadow-sm">
            {/* Step 1: Personal Info */}
            {currentStep === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2 sm:col-span-2">
                    <Label className="font-semibold">الاسم الكامل *</Label>
                    <Input
                      placeholder="محمد أحمد العتيبي"
                      value={formData.fullName || ''}
                      onChange={(e) => updateForm('fullName', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">العمر *</Label>
                    <Input
                      type="number"
                      placeholder="25"
                      value={formData.age || ''}
                      onChange={(e) => updateForm('age', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">الجنس *</Label>
                    <RadioGroup
                      value={formData.gender}
                      onValueChange={(v) => updateForm('gender', v)}
                      className="flex gap-4 pt-1"
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="male" id="male" />
                        <Label htmlFor="male" className="cursor-pointer">ذكر</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="female" id="female" />
                        <Label htmlFor="female" className="cursor-pointer">أنثى</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">رقم الهاتف *</Label>
                    <Input
                      type="tel"
                      placeholder="+966 500 000 000"
                      value={formData.phone || ''}
                      onChange={(e) => updateForm('phone', e.target.value)}
                      className="h-11"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">البريد الإلكتروني *</Label>
                    <Input
                      type="email"
                      placeholder="example@email.com"
                      value={formData.email || ''}
                      onChange={(e) => updateForm('email', e.target.value)}
                      className="h-11"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label className="font-semibold">كلمة المرور *</Label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={formData.password || ''}
                      onChange={(e) => updateForm('password', e.target.value)}
                      className="h-11"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">الدولة *</Label>
                    <Input
                      placeholder="المملكة العربية السعودية"
                      value={formData.country || ''}
                      onChange={(e) => updateForm('country', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">المدينة *</Label>
                    <Input
                      placeholder="الرياض"
                      value={formData.city || ''}
                      onChange={(e) => updateForm('city', e.target.value)}
                      className="h-11"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Body Data */}
            {currentStep === 2 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="font-semibold">الوزن الحالي (كجم) *</Label>
                    <Input
                      type="number"
                      placeholder="85"
                      value={formData.currentWeight || ''}
                      onChange={(e) => updateForm('currentWeight', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">الوزن المستهدف (كجم) *</Label>
                    <Input
                      type="number"
                      placeholder="75"
                      value={formData.targetWeight || ''}
                      onChange={(e) => updateForm('targetWeight', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">الطول (سم) *</Label>
                    <Input
                      type="number"
                      placeholder="175"
                      value={formData.height || ''}
                      onChange={(e) => updateForm('height', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">نسبة الدهون (%) - اختياري</Label>
                    <Input
                      type="number"
                      placeholder="22"
                      value={formData.bodyFat || ''}
                      onChange={(e) => updateForm('bodyFat', e.target.value)}
                      className="h-11"
                    />
                  </div>
                </div>

                {/* Photo Upload Section */}
                <Separator />
                <div>
                  <h3 className="font-bold text-foreground mb-1">صور الجسم - اختياري</h3>
                  <p className="text-muted-foreground text-xs mb-4">
                    لمساعدة المدرب على تصميم أفضل خطة ممكنة
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    {['أمامي', 'جانبي', 'خلفي'].map((type, i) => (
                      <div
                        key={i}
                        className="border-2 border-dashed border-border rounded-2xl p-4 text-center hover:border-orange-300 hover:bg-orange-50/50 dark:hover:bg-orange-500/5 transition-all cursor-pointer"
                      >
                        <Camera className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                        <p className="text-xs font-medium text-muted-foreground">{type}</p>
                        <p className="text-xs text-muted-foreground/60 mt-0.5">اضغط لرفع</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Health */}
            {currentStep === 3 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="font-semibold">أمراض مزمنة</Label>
                  <Textarea
                    placeholder="مثال: سكري، ضغط، كولسترول..."
                    rows={2}
                    value={formData.chronicDiseases || ''}
                    onChange={(e) => updateForm('chronicDiseases', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold">إصابات سابقة أو حالية</Label>
                  <Textarea
                    placeholder="مثال: إصابة في الركبة، ألم الظهر..."
                    rows={2}
                    value={formData.injuries || ''}
                    onChange={(e) => updateForm('injuries', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold">عمليات جراحية سابقة</Label>
                  <Textarea
                    placeholder="مثال: عملية انزلاق غضروفي..."
                    rows={2}
                    value={formData.surgeries || ''}
                    onChange={(e) => updateForm('surgeries', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold">أدوية حالية</Label>
                  <Input
                    placeholder="اكتب الأدوية التي تتناولها حالياً"
                    value={formData.medications || ''}
                    onChange={(e) => updateForm('medications', e.target.value)}
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold">حساسية من أطعمة معينة</Label>
                  <Input
                    placeholder="مثال: حساسية من المكسرات، اللاكتوز..."
                    value={formData.foodAllergies || ''}
                    onChange={(e) => updateForm('foodAllergies', e.target.value)}
                    className="h-11"
                  />
                </div>
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-4 text-sm text-blue-700 dark:text-blue-400">
                  ⚕️ جميع معلوماتك الصحية سرية تماماً وتُستخدم فقط لتصميم خطتك بأمان
                </div>
              </div>
            )}

            {/* Step 4: Lifestyle */}
            {currentStep === 4 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="font-semibold">طبيعة العمل *</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {workplaceOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm('workplace', opt.value)}
                        className={cn(
                          'p-3 rounded-xl border-2 text-sm font-semibold text-right transition-all',
                          formData.workplace === opt.value
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400'
                            : 'border-border text-foreground hover:border-orange-300'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="font-semibold">ساعات النوم يومياً</Label>
                    <Input
                      type="number"
                      placeholder="7"
                      value={formData.sleepHours || ''}
                      onChange={(e) => updateForm('sleepHours', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">عدد الوجبات اليومية</Label>
                    <Input
                      type="number"
                      placeholder="3"
                      value={formData.mealsCount || ''}
                      onChange={(e) => updateForm('mealsCount', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">كمية المياه يومياً (لتر)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      placeholder="2.5"
                      value={formData.waterLiters || ''}
                      onChange={(e) => updateForm('waterLiters', e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">مستوى التوتر (1-10)</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      placeholder="5"
                      value={formData.stressLevel || ''}
                      onChange={(e) => updateForm('stressLevel', e.target.value)}
                      className="h-11"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Training */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="font-semibold">هل تتمرن حالياً؟</Label>
                  <RadioGroup
                    value={formData.currentlyTraining ? 'yes' : 'no'}
                    onValueChange={(v) => updateForm('currentlyTraining', v === 'yes')}
                    className="flex gap-6"
                  >
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="yes" id="training-yes" />
                      <Label htmlFor="training-yes" className="cursor-pointer">نعم</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="no" id="training-no" />
                      <Label htmlFor="training-no" className="cursor-pointer">لا</Label>
                    </div>
                  </RadioGroup>
                </div>

                {formData.currentlyTraining && (
                  <div className="space-y-2">
                    <Label className="font-semibold">سنوات الخبرة في التمرين</Label>
                    <Input
                      type="number"
                      placeholder="2"
                      value={formData.trainingYears || ''}
                      onChange={(e) => updateForm('trainingYears', e.target.value)}
                      className="h-11"
                    />
                  </div>
                )}

                <div className="space-y-3">
                  <Label className="font-semibold">مكان التمرين المفضّل</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: 'gym', label: 'جيم', icon: '🏋️' },
                      { value: 'home', label: 'منزل', icon: '🏠' },
                      { value: 'both', label: 'كلاهما', icon: '✅' },
                      { value: 'outdoor', label: 'خارجي', icon: '🌳' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm('trainingLocation', opt.value)}
                        className={cn(
                          'p-3 rounded-xl border-2 text-sm font-semibold transition-all flex items-center gap-2',
                          formData.trainingLocation === opt.value
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400'
                            : 'border-border text-foreground hover:border-orange-300'
                        )}
                      >
                        <span>{opt.icon}</span>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="font-semibold">الأدوات المتاحة (للمنزل)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      'دمبلز', 'بار أوزان', 'رباط مقاومة', 'حلقات TRX',
                      'دراجة ثابتة', 'أجهزة منزلية', 'لا توجد أدوات',
                    ].map((eq) => (
                      <div key={eq} className="flex items-center gap-2">
                        <Checkbox
                          id={eq}
                          checked={(formData.availableEquipment || []).includes(eq)}
                          onCheckedChange={(checked) => {
                            const curr = formData.availableEquipment || [];
                            updateForm(
                              'availableEquipment',
                              checked ? [...curr, eq] : curr.filter((e) => e !== eq)
                            );
                          }}
                        />
                        <Label htmlFor={eq} className="cursor-pointer text-sm">{eq}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 6: Goal */}
            {currentStep === 6 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="font-semibold text-base">ما هو هدفك الأساسي؟ *</Label>
                  <div className="space-y-3">
                    {goalOptions.map((goal) => (
                      <button
                        key={goal.value}
                        type="button"
                        onClick={() => updateForm('goal', goal.value)}
                        className={cn(
                          'w-full p-4 rounded-2xl border-2 text-right transition-all flex items-center gap-4',
                          formData.goal === goal.value
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10'
                            : 'border-border hover:border-orange-300 hover:bg-secondary/50'
                        )}
                      >
                        <span className="text-2xl shrink-0">{goal.emoji}</span>
                        <div className="flex-1">
                          <div className={cn(
                            'font-bold',
                            formData.goal === goal.value ? 'text-orange-600 dark:text-orange-400' : 'text-foreground'
                          )}>
                            {goal.label}
                          </div>
                          <div className="text-sm text-muted-foreground">{goal.desc}</div>
                        </div>
                        {formData.goal === goal.value && (
                          <Check className="w-5 h-5 text-orange-500 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Package Selection */}
                <Separator />
                <div className="space-y-3">
                  <Label className="font-semibold text-base">اختر الباقة</Label>
                  <div className="space-y-3">
                    {[
                      { value: 'basic', name: 'الأساسية', price: '299 ج.م/شهر', features: 'نظام غذائي + برنامج تدريب' },
                      { value: 'pro', name: 'الاحترافية', price: '499 ج.م/شهر', features: 'كل شيء + متابعة أسبوعية', popular: true },
                      { value: 'elite', name: 'النخبة', price: '799 ج.م/شهر', features: 'تجربة VIP كاملة' },
                    ].map((pkg) => (
                      <button
                        key={pkg.value}
                        type="button"
                        onClick={() => updateForm('selectedPackage', pkg.value)}
                        className={cn(
                          'w-full p-4 rounded-2xl border-2 text-right transition-all flex items-center justify-between',
                          formData.selectedPackage === pkg.value
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10'
                            : 'border-border hover:border-orange-300'
                        )}
                      >
                        <div>
                          <div className={cn(
                            'font-bold flex items-center gap-2',
                            formData.selectedPackage === pkg.value ? 'text-orange-600 dark:text-orange-400' : 'text-foreground'
                          )}>
                            {pkg.name}
                            {pkg.popular && (
                              <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full">الأكثر شيوعاً</span>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">{pkg.features}</div>
                        </div>
                        <div className="font-black text-orange-500">{pkg.price}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-6">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
              className="rounded-xl px-6 h-11"
            >
              <ChevronRight className="w-4 h-4 ml-1" />
              السابق
            </Button>

            {currentStep < totalSteps ? (
              <Button
                onClick={nextStep}
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl px-6 h-11 shadow-lg shadow-orange-500/25"
              >
                التالي
                <ChevronLeft className="w-4 h-4 mr-1" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={isLoading}
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl px-8 h-11 shadow-lg shadow-orange-500/25"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    جاري إرسال البيانات...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    إكمال التسجيل
                  </div>
                )}
              </Button>
            )}
          </div>

          <p className="text-center text-muted-foreground text-xs mt-6">
            لديك حساب بالفعل؟{' '}
            <Link href="/auth/login" className="text-orange-500 font-semibold hover:underline">
              تسجيل الدخول
            </Link>
          </p>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
