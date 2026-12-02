'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Route error boundary (full-sweep 2026-12-02) — without it, a render error
 * anywhere produced Next's default crash screen. Arabic, honest, recoverable.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Keep the real error visible in the console for diagnosis.
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/[0.15] flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-foreground mb-3">حدث خطأ غير متوقع</h1>
          <p className="text-muted-foreground leading-relaxed">
            واجهت الصفحة مشكلة أثناء التحميل. حاول مرة أخرى — ولو استمرت المشكلة، حدّث الصفحة أو تواصل مع الدعم.
          </p>
        </div>
        <Button onClick={reset} className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-11 px-6 font-semibold">
          <RotateCcw className="w-4 h-4 ml-2" />
          إعادة المحاولة
        </Button>
      </div>
    </main>
  );
}
