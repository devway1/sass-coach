'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Flame, MailCheck, ArrowRight, Send } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { toast } from 'sonner';

const forgotSchema = z.object({
  email: z.string().email('بريد إلكتروني غير صحيح'),
});

type ForgotForm = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (data: ForgotForm) => {
    setIsLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: data.email }, { auth: false });
      setSentEmail(data.email);
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'حدث خطأ، يرجى المحاولة مجدداً');
      } else {
        toast.error('تعذر الاتصال بالخادم، تأكد أن الخادم يعمل وحاول مجدداً');
      }
    } finally {
      setIsLoading(false);
    }
  };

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

          {sentEmail ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <MailCheck className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h1 className="text-2xl font-black text-foreground mb-3">تحقق من بريدك الإلكتروني</h1>
              <p className="text-muted-foreground leading-relaxed mb-3">
                إذا كان البريد <span className="font-semibold text-foreground" dir="ltr">{sentEmail}</span> مسجلاً
                لدينا، فقد أرسلنا إليه رابطاً لإعادة تعيين كلمة المرور.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed mb-8">
                الرابط صالح لمدة ساعة واحدة. إذا لم تجد الرسالة، تحقق من مجلد الرسائل غير المرغوب فيها (Spam).
              </p>
              <Link href="/auth/login">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 px-8 font-semibold">
                  العودة إلى تسجيل الدخول
                  <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
                </Button>
              </Link>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setSentEmail(null)}
                  className="text-sm text-orange-500 hover:text-orange-600 dark:text-orange-400 font-medium"
                >
                  استخدام بريد إلكتروني آخر
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-black text-foreground mb-2">نسيت كلمة المرور؟</h1>
                <p className="text-muted-foreground">
                  أدخل بريدك الإلكتروني وسنرسل إليك رابطاً لإعادة تعيين كلمة المرور
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="font-semibold">البريد الإلكتروني</Label>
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

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 font-semibold"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                      جاري الإرسال...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="w-4 h-4" />
                      إرسال رابط إعادة التعيين
                    </span>
                  )}
                </Button>
              </form>

              <p className="text-sm text-muted-foreground mt-8 text-center">
                تذكّرت كلمة المرور؟{' '}
                <Link href="/auth/login" className="text-orange-500 hover:text-orange-600 dark:text-orange-400 font-semibold">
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
