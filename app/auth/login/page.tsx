'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { loginWithApi } from '@/components/shared/auth-provider';
import { ApiError, api, roleHome, tokenStore, mapApiUser } from '@/lib/api';
import { useAuthStore } from '@/store';
import type { SuccessStory } from '@/components/marketing/transformations-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Eye, EyeOff, Flame, LogIn, ArrowLeft, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { toast } from 'sonner';

const loginSchema = z.object({
  email: z.string().email('بريد إلكتروني غير صحيح'),
  password: z.string().min(6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Testimonial is a real published success story from GET /stories — never
  // invented numbers. Hidden entirely if the API is unreachable.
  const [story, setStory] = useState<SuccessStory | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<SuccessStory[]>('/stories', { auth: false });
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setStory(data.find((s) => s.isFeatured) ?? data[0]);
        }
      } catch {
        if (!cancelled) setStory(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const storyChange =
    story && story.beforeWeight != null && story.afterWeight != null
      ? `${story.afterWeight < story.beforeWeight ? '-' : '+'}${Math.round(Math.abs(story.afterWeight - story.beforeWeight) * 10) / 10} كجم${
          story.durationWeeks != null ? ` في ${story.durationWeeks} أسابيع` : ''
        }`
      : null;

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const result = await loginWithApi(data.email, data.password);
      // Admin two-factor (owner setting): the API withholds the session and
      // emails a 6-digit code instead — switch to the OTP step.
      if ((result as any)?.requiresOtp) {
        setOtpStep({ userId: (result as any).userId, email: (result as any).email || data.email });
        toast.info('أرسلنا رمز تحقق من 6 أرقام إلى بريدك الإلكتروني');
        return;
      }
      toast.success('تم تسجيل الدخول بنجاح');
      router.push(roleHome(result?.user?.role));
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'بيانات الدخول غير صحيحة');
      } else {
        toast.error('تعذر الاتصال بالخادم، تأكد أن الخادم يعمل وحاول مجدداً');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ---- Two-factor step (only when the owner enabled adminTwoFactor) ----
  const [otpStep, setOtpStep] = useState<{ userId: string; email: string } | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const handleVerifyOtp = async () => {
    if (!otpStep || otpCode.trim().length !== 6) {
      toast.error('أدخل رمز التحقق المكوّن من 6 أرقام');
      return;
    }
    setVerifyingOtp(true);
    try {
      const data = await api.post<any>('/auth/verify-otp', { userId: otpStep.userId, code: otpCode.trim() }, { auth: false });
      if (data.accessToken) {
        tokenStore.set(data.accessToken, data.refreshToken);
        useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
      }
      if (data.user) useAuthStore.getState().setUser(mapApiUser(data.user));
      toast.success('تم تسجيل الدخول بنجاح');
      router.push(roleHome(data?.user?.role));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'تعذر التحقق من الرمز');
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[radial-gradient(ellipse_70%_50%_at_80%_-10%,hsl(17_96%_46%/0.14),transparent_60%)] bg-background">
      {/* Left Side - Form */}
      <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:px-16 xl:px-20">
        <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-lg sm:p-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          {/* Header */}
          <div className="flex items-center justify-between mb-10">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-foreground">SASS-Coach</span>
                <span className="text-xs text-orange-500 font-bold">PRO</span>
              </div>
            </Link>
            <ThemeToggle />
          </div>

          {/* Title */}
          <div className="mb-8">
            <h1 className="text-2xl font-black text-foreground mb-2">أهلاً بعودتك!</h1>
            <p className="text-muted-foreground">سجّل دخولك لمتابعة رحلتك الرياضية</p>
          </div>

          {/* Form */}
          {otpStep ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-orange-200 bg-orange-50 dark:bg-orange-500/10 dark:border-orange-500/30 p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold text-foreground">المصادقة الثنائية مفعّلة لحسابات المدراء</p>
                  <p className="text-muted-foreground mt-1">أدخل رمز التحقق المرسل إلى {otpStep.email} — الرمز صالح لمدة 10 دقائق.</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="otp-code" className="font-semibold">رمز التحقق</Label>
                <Input
                  id="otp-code"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={6}
                  placeholder="••••••"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="input-field h-12 text-center text-lg tracking-[0.5em]"
                />
              </div>
              <Button onClick={handleVerifyOtp} disabled={verifyingOtp} className="w-full h-12 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold">
                {verifyingOtp ? 'جاري التحقق...' : 'تحقق ودخول'}
              </Button>
              <button type="button" onClick={() => { setOtpStep(null); setOtpCode(''); }} className="text-sm text-muted-foreground hover:text-foreground">
                → العودة لتسجيل الدخول
              </button>
            </div>
          ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="font-semibold">
                البريد الإلكتروني
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="example@email.com"
                className="input-field h-12"
                dir="ltr"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-destructive text-xs">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="font-semibold">
                  كلمة المرور
                </Label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs text-orange-500 hover:text-orange-600 dark:text-orange-400 font-medium"
                >
                  نسيت كلمة المرور؟
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="input-field h-12 pl-10"
                  dir="ltr"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-destructive text-xs">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  جاري تسجيل الدخول...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <LogIn className="w-4 h-4" />
                  تسجيل الدخول
                </div>
              )}
            </Button>
          </form>
          )}

          <Separator className="my-6" />

          {/* Register Link */}
          <p className="text-center text-muted-foreground text-sm">
            ليس لديك حساب؟{' '}
            <Link href="/register" className="text-orange-500 hover:text-orange-600 dark:text-orange-400 font-semibold">
              سجّل الآن
            </Link>
          </p>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              العودة للموقع الرئيسي
            </Link>
          </div>
        </div>
      </div>

      {/* Right Side - Visual */}
      <div className="hidden lg:block relative w-1/2 xl:w-2/5">
        <div className="absolute inset-0 bg-black">
          {/* Generated decorative arena image — no fake person presented as a coach/client */}
          <img
            src="/generated/arena-dark.webp"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
        </div>

        {/* Content on image */}
        <div className="relative z-10 flex flex-col justify-center h-full p-12">
          <div className="space-y-6">
            <div className="w-16 h-16 bg-orange-500/20 border border-orange-500/30 rounded-2xl flex items-center justify-center">
              <Flame className="w-8 h-8 text-orange-400" />
            </div>
            <h2 className="text-3xl font-black text-white leading-snug">
              رحلتك نحو
              <br />
              <span className="text-orange-400">الجسم المثالي</span>
              <br />
              تبدأ هنا
            </h2>
            <p className="text-gray-300 text-base leading-relaxed max-w-xs">
              سجّل دخولك لمتابعة خطتك ونتائجك مع مدربك
            </p>

            {/* Testimonial — a real published story, loaded from the API */}
            {story && (
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-5 max-w-xs">
                <p className="text-gray-200 text-sm leading-relaxed mb-4">
                  &quot;{story.story}&quot;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center shrink-0">
                    <span className="text-white text-xs font-black">
                      {story.clientName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
                    </span>
                  </div>
                  <div>
                    <div className="text-white text-sm font-semibold">{story.clientName}</div>
                    {storyChange && <div className="text-gray-400 text-xs">{storyChange}</div>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
