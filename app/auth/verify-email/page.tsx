'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { CheckCircle2, XCircle, Loader2, Flame } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setState('error');
        setErrorMessage('رابط التأكيد غير مكتمل — تأكد من فتح الرابط كما وصلك في البريد تماماً.');
        return;
      }
      try {
        await api.post('/auth/verify-email', { token }, { auth: false });
        if (!cancelled) setState('done');
      } catch (e) {
        if (!cancelled) {
          setState('error');
          setErrorMessage(e instanceof ApiError ? e.message : 'تعذر تأكيد البريد الإلكتروني');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-5">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-foreground">SASS-Coach</span>
        </Link>

        {state === 'working' && (
          <div className="rounded-2xl border border-border bg-card p-8 space-y-3">
            <Loader2 className="w-10 h-10 text-orange-500 animate-spin mx-auto" />
            <p className="font-semibold text-foreground">جاري تأكيد بريدك الإلكتروني…</p>
          </div>
        )}

        {state === 'done' && (
          <div className="rounded-2xl border border-green-200 bg-green-50 dark:bg-green-500/10 dark:border-green-500/30 p-8 space-y-3">
            <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
            <h1 className="text-xl font-black text-foreground">تم تأكيد بريدك بنجاح 🎉</h1>
            <p className="text-muted-foreground">حسابك مفعّل الآن — يمكنك تسجيل الدخول وبدء رحلتك.</p>
            <Link href="/auth/login" className="inline-block px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold">
              تسجيل الدخول
            </Link>
          </div>
        )}

        {state === 'error' && (
          <div className="rounded-2xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 p-8 space-y-3">
            <XCircle className="w-10 h-10 text-red-500 mx-auto" />
            <h1 className="text-xl font-black text-foreground">تعذر تأكيد البريد</h1>
            <p className="text-muted-foreground">{errorMessage}</p>
            <p className="text-sm text-muted-foreground">روابط التأكيد تنتهي بعد 24 ساعة. أنشئ حساباً جديداً أو تواصل مع الدعم إن استمرت المشكلة.</p>
            <Link href="/auth/login" className="inline-block px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold">
              تسجيل الدخول
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={(
      <div className="min-h-screen bg-background flex items-center justify-center px-4" role="status" aria-label="جاري تحميل صفحة تأكيد البريد">
        <div className="w-full max-w-md space-y-5" aria-hidden="true">
          <Skeleton className="mx-auto h-10 w-44 rounded-xl" />
          <div className="space-y-4 rounded-2xl border border-border bg-card p-8">
            <Skeleton className="mx-auto h-10 w-10 rounded-full" />
            <Skeleton className="mx-auto h-5 w-64 max-w-full" />
            <Skeleton className="mx-auto h-4 w-48 max-w-full" />
          </div>
        </div>
      </div>
    )}>
      <VerifyEmailInner />
    </Suspense>
  );
}
