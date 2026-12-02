'use client';

import { useEffect, useState } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';

/**
 * Shared cancel-subscription dialog (owner spec, Dec 2026): cancelling is
 * impossible without a written reason — for the trainee, the coach and the
 * admin alike. The reason, the actor and the timestamp are stored on the
 * subscription and shown in the trainee's history and the admin's client
 * view. Used by the trainee subscription page, the coach trainee page and
 * the admin clients dialog so every cancel path behaves identically.
 */
export function CancelSubscriptionDialog({
  open,
  onOpenChange,
  subscriptionId,
  packageName,
  onCancelled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionId: string | null;
  packageName?: string;
  onCancelled?: () => void;
}) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setReason('');
  }, [open, subscriptionId]);

  const submit = async () => {
    if (!subscriptionId || !reason.trim() || submitting) return;
    setSubmitting(true);
    try {
      await api.post(`/subscriptions/${subscriptionId}/cancel`, { reason: reason.trim() });
      toast.success('تم إلغاء الاشتراك');
      onOpenChange(false);
      onCancelled?.();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'تعذر إلغاء الاشتراك');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>إلغاء الاشتراك</AlertDialogTitle>
          <AlertDialogDescription>
            {packageName
              ? `سيتم إلغاء اشتراك «${packageName}» نهائيًا. `
              : 'سيتم إلغاء هذا الاشتراك نهائيًا. '}
            كتابة سبب الإلغاء إلزامية — بيظهر السبب ومين ألغى الاشتراك في سجل الاشتراكات.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <Label htmlFor="cancel-reason" className="font-semibold">سبب الإلغاء *</Label>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="اكتب سبب الإلغاء بوضوح…"
            rows={3}
            autoFocus
          />
        </div>
        <div className="flex gap-3 justify-end">
          <AlertDialogCancel className="rounded-lg" disabled={submitting}>تراجع</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-lg bg-red-500 hover:bg-red-600 text-white"
            disabled={!reason.trim() || submitting}
            onClick={(e) => { e.preventDefault(); submit(); }}
          >
            {submitting ? 'جارٍ الإلغاء...' : 'تأكيد الإلغاء'}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Human label for who cancelled a subscription, from the stored actor. */
export function cancelledByLabel(sub: any, viewerIsTrainee = false): string {
  const role = sub?.cancelledByRole;
  const name = sub?.cancelledBy?.fullName;
  if (role === 'TRAINEE') return viewerIsTrainee ? 'أنت' : (name || 'المتدرب');
  if (role === 'COACH') return `المدرب ${name || sub?.coach?.fullName || ''}`.trim();
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') return 'الإدارة';
  return name || '—';
}
