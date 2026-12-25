'use client';

import type { LucideIcon } from 'lucide-react';
import { Inbox, RotateCcw, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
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
    <Badge variant="warning" className="font-bold">
      بيانات تجريبية — الخادم غير متصل
    </Badge>
  );
}

export function LoadingNote({ label = 'جاري تحميل البيانات من الخادم…' }: { label?: string }) {
  return (
    <p className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground" role="status">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary/25 border-t-primary" aria-hidden="true" />
      {label}
    </p>
  );
}

/**
 * Shared empty state — an invitation to act, not a dead end.
 * Used wherever a list/section legitimately has no data yet.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center', className)}>
      <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-base font-extrabold text-foreground">{title}</p>
      {description && <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/**
 * Shared error state with a real recovery path (retry), replacing the
 * hand-rolled red banners that said «حاول مجدداً» with nothing to click.
 */
export function ErrorState({
  title = 'تعذّر تحميل البيانات',
  description = 'حدثت مشكلة أثناء الاتصال بالخادم. تأكد من اتصالك وحاول مرة أخرى.',
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center', className)}>
      <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-base font-extrabold text-foreground">{title}</p>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="mt-3">
          <RotateCcw aria-hidden="true" />
          إعادة المحاولة
        </Button>
      )}
    </div>
  );
}

/** Compact inline error banner with retry, for pages that keep their chrome visible. */
export function ErrorBanner({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn('flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3', className)}>
      <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        {message}
      </p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive">
          <RotateCcw aria-hidden="true" />
          إعادة المحاولة
        </Button>
      )}
    </div>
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
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-destructive/10 text-destructive"><WifiOff className="h-8 w-8" aria-hidden="true" /></div>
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
      <AlertDialogContent className="rounded-3xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">إلغاء</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            حذف نهائي
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
