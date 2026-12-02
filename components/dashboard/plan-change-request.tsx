'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Clock, Plus, Send, Trash2 } from 'lucide-react';

export type PlanChangeType = 'NUTRITION' | 'WORKOUT';

type ChangeRequest = {
  id: string;
  planType: PlanChangeType;
  planId: string;
  planTitle: string | null;
  message: string;
  status: 'PENDING' | 'DONE' | 'DISMISSED';
  coachResponse: string | null;
  createdAt: string;
  resolvedAt: string | null;
  coach?: { id: string; fullName: string } | null;
};

const TYPE_LABEL: Record<PlanChangeType, string> = {
  NUTRITION: 'الخطة الغذائية',
  WORKOUT: 'البرنامج التدريبي',
};

const STATUS_META: Record<ChangeRequest['status'], { label: string; className: string }> = {
  PENDING: { label: 'قيد المراجعة', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  DONE: { label: 'تم التنفيذ', className: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' },
  DISMISSED: { label: 'مرفوض', className: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' },
};

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * «طلب تعديل» — real plan change request (replaces the old toast-only hint).
 * Rendered by the trainee plan pages only when a plan exists AND the trainee
 * has an ACTIVE subscription (the gate stays in the pages). The button opens a
 * dialog: a form to describe the change, or — when a PENDING request already
 * exists for this plan type — the existing request with a cancel action.
 */
export function PlanChangeRequestButton({
  planType,
  planId,
  className,
}: {
  planType: PlanChangeType;
  planId: string;
  className?: string;
}) {
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.get<any>('/plan-change-requests/mine');
      setRequests(Array.isArray(data) ? data : data?.items || []);
    } catch {
      /* stays empty — the dialog still lets the trainee write a request */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pending = requests.find((r) => r.planType === planType && r.status === 'PENDING') || null;
  const latestResolved = requests.find((r) => r.planType === planType && r.status !== 'PENDING') || null;

  const submit = async () => {
    const text = message.trim();
    if (text.length < 3) {
      toast.error('اكتب ما تريد تعديله أولاً');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/plan-change-requests', { planType, planId, message: text });
      toast.success('تم إرسال طلب التعديل إلى مدربك');
      setMessage('');
      setOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال طلب التعديل، حاول مرة أخرى');
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async () => {
    if (!pending) return;
    setCancelling(true);
    try {
      await api.delete(`/plan-change-requests/${pending.id}`);
      toast.success('تم إلغاء طلب التعديل');
      setOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إلغاء الطلب، حاول مرة أخرى');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} className={className}>
        {pending ? <Clock className="w-4 h-4 ml-2" /> : <Plus className="w-4 h-4 ml-2" />}
        {pending ? 'طلب تعديل قيد المراجعة' : 'طلب تعديل'}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>طلب تعديل — {TYPE_LABEL[planType]}</DialogTitle>
            <DialogDescription>
              {pending
                ? 'لديك طلب تعديل قيد المراجعة لدى مدربك لهذه الخطة.'
                : 'اكتب لمدربك ما تريد تغييره في خطتك، وسيصله الطلب مباشرة.'}
            </DialogDescription>
          </DialogHeader>

          {pending ? (
            <div className="space-y-3">
              <div className="border border-border rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">{pending.planTitle || TYPE_LABEL[planType]}</span>
                  <Badge variant="outline" className={STATUS_META.PENDING.className}>
                    {STATUS_META.PENDING.label}
                  </Badge>
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap">{pending.message}</p>
                <p className="text-xs text-muted-foreground">
                  أُرسل في {fmtDate(pending.createdAt)}
                  {pending.coach?.fullName ? ` · إلى المدرب ${pending.coach.fullName}` : ''}
                </p>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>
                  إغلاق
                </Button>
                <Button
                  variant="outline"
                  className="rounded-xl text-destructive border-red-200 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
                  onClick={cancel}
                  disabled={cancelling}
                >
                  <Trash2 className="w-4 h-4 ml-1" />
                  {cancelling ? 'جاري الإلغاء...' : 'إلغاء الطلب'}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-3">
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={1000}
                rows={4}
                placeholder={
                  planType === 'NUTRITION'
                    ? 'مثال: أريد زيادة البروتين وتقليل الكربوهيدرات في وجبة العشاء...'
                    : 'مثال: أريد استبدال تمرين السكوات بسبب ألم في الركبة...'
                }
                className="rounded-xl resize-none"
              />
              {latestResolved && (
                <div className="border border-border rounded-xl p-3 space-y-1.5 bg-secondary/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">آخر طلب سابق</span>
                    <Badge variant="outline" className={STATUS_META[latestResolved.status].className}>
                      {STATUS_META[latestResolved.status].label}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(latestResolved.createdAt)} · {latestResolved.message}
                  </p>
                  {latestResolved.coachResponse && (
                    <p className="text-xs text-foreground">رد المدرب: {latestResolved.coachResponse}</p>
                  )}
                </div>
              )}
              <DialogFooter className="gap-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>
                  إغلاق
                </Button>
                <Button
                  className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl"
                  onClick={submit}
                  disabled={submitting || message.trim().length < 3}
                >
                  <Send className="w-4 h-4 ml-1" />
                  {submitting ? 'جاري الإرسال...' : 'إرسال الطلب'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
