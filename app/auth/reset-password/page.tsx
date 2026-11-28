'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Flame, KeyRound, AlertTriangle } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { toast } from 'sonner';

const resetSchema = z
  .object({
    password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
    confirmPassword: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  });

type ResetForm = z.infer<typeof resetSchema>;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (data: ResetForm) => {
    if (!token) return;
    setIsLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password: data.password }, { auth: false });
      toast.success('تم تغيير كلمة المرور بنجاح، يمكنك تسجيل الدخول الآن');
      router.push('/auth/login');
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'رابط إعادة التعيين غير صالح أو منتهي الصلاحية');
      } else {
        toast.error('تعذر الاتصال بالخادم، تأكد أن الخادم يعمل وحاول مجدداً');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="text-center">
        <div className="w-16 h-16 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
        </div>
        <h1 className="text-2xl font-black text-foreground mb-3">رابط غير صالح</h1>
        <p className="text-muted-foreground leading-relaxed mb-8">
          رابط إعادة تعيين كلمة المرور مفقود أو غير مكتمل. اطلب رابطاً جديداً من صفحة نسيت كلمة المرور.
        </p>
        <Link href="/auth/forgot-password">
          <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 px-8 font-semibold">
            طلب رابط جديد
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-black text-foreground mb-2">إعادة تعيين كلمة المرور</h1>
        <p className="text-muted-foreground">اختر كلمة مرور جديدة قوية لحسابك</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="password" className="font-semibold">كلمة المرور الجديدة</Label>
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
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-destructive text-xs">{errors.password.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="font-semibold">تأكيد كلمة المرور</Label>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            className="input-field h-12"
            dir="ltr"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="text-destructive text-xs">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 font-semibold"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
              جاري الحفظ...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <KeyRound className="w-4 h-4" />
              حفظ كلمة المرور الجديدة
            </span>
          )}
        </Button>
      </form>

      <p className="text-sm text-muted-foreground mt-8 text-center">
        انتهت صلاحية الرابط؟{' '}
        <Link href="/auth/forgot-password" className="text-orange-500 hover:text-orange-600 dark:text-orange-400 font-semibold">
          اطلب رابطاً جديداً
        </Link>
      </p>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-background flex">
      <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:px-16 xl:px-20">
        <div className="max-w-md w-full mx-auto">
          <div className="flex items-center justify-between mb-10">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-foreground">SASS-Coach</span>
                <span className="text-xs text-orange-500 font-bold">COACHING</span>
              </div>
            </Link>
            <ThemeToggle />
          </div>

          <Suspense
            fallback={
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin inline-block" />
                جاري التحميل...
              </p>
            }
          >
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
