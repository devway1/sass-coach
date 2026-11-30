'use client';

import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

/** Honest label shown when a dashboard is displaying static fallback data because the API is unreachable. */
export function DemoBadge() {
  return (
    <Badge variant="outline" className="border-amber-400 text-amber-600 dark:text-amber-400 font-semibold">
      بيانات تجريبية — الخادم غير متصل
    </Badge>
  );
}

export function LoadingNote() {
  return (
    <p className="text-sm text-muted-foreground flex items-center gap-2">
      <span className="w-4 h-4 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin inline-block" />
      جاري تحميل البيانات من الخادم...
    </p>
  );
}

/**
 * Honest error screen shown when the API is unreachable during session
 * hydration (server down / offline). The user is still signed in — their
 * token is kept — so this offers a retry instead of bouncing them to the
 * login page as if they were logged out.
 */
export function ServerUnreachableNote() {
  return (
    <div className="text-center max-w-md px-6" dir="rtl">
      <p className="text-4xl mb-4">📡</p>
      <h1 className="text-xl font-bold text-foreground mb-2">تعذّر الاتصال بالخادم</h1>
      <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
        لا يمكن الوصول إلى خادم المنصة حالياً — قد يكون متوقفاً مؤقتاً أو انقطع اتصالك بالإنترنت.
        جلستك محفوظة، جرّب إعادة المحاولة بعد لحظات.
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
        >
          إعادة المحاولة
        </button>
        <a
          href="/"
          className="px-5 py-2.5 rounded-lg border border-border text-sm font-semibold text-foreground hover:bg-secondary transition-colors"
        >
          العودة للرئيسية
        </a>
      </div>
    </div>
  );
}

export function ConfirmDeleteDialog({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-lg">إلغاء</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-lg"
          >
            حذف نهائي
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
