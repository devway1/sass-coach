'use client';

/**
 * Shared exercise-library card (Ahmed's card spec, LIBRARY-PLAN.md):
 * - the image appears COMPLETE inside the card (object-contain, no crop);
 *   clicking it opens it fullscreen in a lightbox dialog;
 * - below the image: the exercise name in Arabic (primary, clear bold font)
 *   and in English — rendered ONCE when both names are the same (the ~880
 *   wger-imported exercises whose nameAr === nameEn);
 * - the muscle-group name sits ON the image, top-left, as a badge;
 * - an eye icon appears below the image ONLY when the exercise has a
 *   videoUrl — clicking it opens the video;
 * - edit + delete buttons when the caller passes handlers (permission is
 *   decided by the parent: admin, or coach with «تطوير المكتبة»).
 * Used by the admin library page (full actions) and the coach plan-builder
 * picker (select/add; edit/delete only when the user can manage the library).
 */
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Eye, Pencil, Trash2 } from 'lucide-react';

export const MUSCLE_GROUPS: { value: string; label: string }[] = [
  { value: 'chest', label: 'الصدر' },
  { value: 'back', label: 'الظهر' },
  { value: 'arms', label: 'الذراعان' },
  { value: 'legs', label: 'الأرجل' },
  { value: 'shoulders', label: 'الأكتاف' },
  { value: 'abs', label: 'البطن' },
  { value: 'full-body', label: 'الجسم الكامل' },
];

export function muscleLabel(v: string): string {
  return MUSCLE_GROUPS.find((g) => g.value === v)?.label || v;
}

/** True when the "Arabic" name is just the English name (wger import state). */
export function isSameExerciseName(nameAr: string, nameEn: string): boolean {
  return nameAr.trim().toLowerCase() === nameEn.trim().toLowerCase();
}

export type LibraryExercise = {
  id: string;
  nameAr: string;
  nameEn: string;
  muscleGroup: string;
  imageStartUrl: string | null;
  imageEndUrl: string | null;
  videoUrl: string | null;
};

export type LibraryCardExercise = LibraryExercise & { isActive?: boolean };

function ImageLightbox({ ex, open, onOpenChange }: { ex: LibraryCardExercise; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [showEnd, setShowEnd] = useState(false);
  useEffect(() => { if (open) setShowEnd(false); }, [open ]);
  const src = showEnd && ex.imageEndUrl ? ex.imageEndUrl : ex.imageStartUrl;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl max-w-4xl w-[94vw] p-4">
        <DialogHeader>
          <DialogTitle className="text-right">
            {ex.nameAr}
            {!isSameExerciseName(ex.nameAr, ex.nameEn) && (
              <span className="text-sm text-muted-foreground font-semibold" dir="ltr"> · {ex.nameEn}</span>
            )}
          </DialogTitle>
        </DialogHeader>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={ex.nameAr}
            className="w-full max-h-[76vh] object-contain rounded-xl bg-secondary/30"
          />
        ) : (
          <div className="h-64 flex items-center justify-center text-5xl">🏋️</div>
        )}
        {ex.imageStartUrl && ex.imageEndUrl && (
          <div className="flex gap-2 justify-center">
            <Button size="sm" variant={!showEnd ? 'default' : 'outline'} className="rounded-lg" onClick={() => setShowEnd(false)}>
              وضع البداية
            </Button>
            <Button size="sm" variant={showEnd ? 'default' : 'outline'} className="rounded-lg" onClick={() => setShowEnd(true)}>
              وضع النهاية
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function LibraryExerciseCard({
  ex,
  canManage = false,
  onEdit,
  onDelete,
  onToggleActive,
  onPick,
}: {
  ex: LibraryCardExercise;
  canManage?: boolean;
  onEdit?: (ex: LibraryCardExercise) => void;
  onDelete?: (ex: LibraryCardExercise) => void;
  onToggleActive?: (ex: LibraryCardExercise) => void;
  onPick?: (ex: LibraryCardExercise) => void;
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const sameName = isSameExerciseName(ex.nameAr, ex.nameEn);
  const stop = (fn?: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn?.(); };
  return (
    <div
      className={`bg-card border border-border rounded-2xl overflow-hidden ${ex.isActive === false ? 'opacity-60' : ''} ${onPick ? 'cursor-pointer hover:border-orange-500/60 hover:ring-1 hover:ring-orange-500/30 transition-all' : ''}`}
      onClick={onPick ? () => onPick(ex) : undefined}
    >
      {/* Image — complete (contain), muscle badge on top-left, click = fullscreen */}
      <div className="relative aspect-[4/3] bg-secondary/40 flex items-center justify-center overflow-hidden">
        {ex.imageStartUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ex.imageStartUrl}
            alt={ex.nameAr}
            className="w-full h-full object-contain cursor-zoom-in"
            loading="lazy"
            onClick={stop(() => setLightboxOpen(true))}
            title="اضغط لعرض الصورة بحجم الشاشة"
          />
        ) : (
          <span className="text-3xl">🏋️</span>
        )}
        <span className="absolute top-2 left-2 bg-black/70 text-white backdrop-blur-sm px-2 py-0.5 rounded-md text-[11px] font-bold pointer-events-none">
          {muscleLabel(ex.muscleGroup)}
        </span>
        {ex.isActive === false && (
          <Badge className="absolute top-2 right-2 text-[11px] bg-red-500/[0.85] text-white pointer-events-none">معطّل</Badge>
        )}
      </div>

      {/* Names below the image — Arabic primary, English secondary */}
      <div className="p-3 space-y-2">
        <div>
          <p className="font-extrabold text-foreground text-[15px] leading-snug">{ex.nameAr}</p>
          {!sameName && (
            <p className="text-xs text-muted-foreground mt-0.5" dir="ltr">{ex.nameEn}</p>
          )}
        </div>

        {(ex.videoUrl || (canManage && (onEdit || onDelete || onToggleActive))) && (
          <div className="flex items-center gap-2 pt-1">
            {ex.videoUrl && (
              <a
                href={ex.videoUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-input bg-background hover:bg-secondary transition-colors"
                title="مشاهدة فيديو الشرح"
                aria-label={`فيديو شرح ${ex.nameAr}`}
              >
                <Eye className="w-4 h-4 text-orange-500" />
              </a>
            )}
            {canManage && onEdit && (
              <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs flex-1" onClick={stop(() => onEdit(ex))}>
                <Pencil className="w-3.5 h-3.5 ml-1" />
                تعديل
              </Button>
            )}
            {canManage && onDelete && (
              <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs text-destructive border-red-200 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10" onClick={stop(() => onDelete(ex))}>
                <Trash2 className="w-3.5 h-3.5 ml-1" />
                حذف
              </Button>
            )}
            {canManage && onToggleActive && (
              <Button size="sm" variant="ghost" className="rounded-lg h-8 text-xs" onClick={stop(() => onToggleActive(ex))}>
                {ex.isActive === false ? 'تفعيل' : 'تعطيل'}
              </Button>
            )}
          </div>
        )}
      </div>

      {lightboxOpen && <ImageLightbox ex={ex} open={lightboxOpen} onOpenChange={setLightboxOpen} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared create/edit dialog for a library exercise                    */
/* ------------------------------------------------------------------ */

const EMPTY_FORM = { nameAr: '', nameEn: '', muscleGroup: 'chest', imageStartUrl: '', imageEndUrl: '', videoUrl: '' };

export function LibraryExerciseEditorDialog({
  open,
  onOpenChange,
  initial,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: LibraryCardExercise | null;
  onSaved: (saved: LibraryCardExercise, isNew: boolean) => void;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? {
      nameAr: initial.nameAr || '', nameEn: initial.nameEn || '', muscleGroup: initial.muscleGroup || 'chest',
      imageStartUrl: initial.imageStartUrl || '', imageEndUrl: initial.imageEndUrl || '', videoUrl: initial.videoUrl || '',
    } : EMPTY_FORM);
  }, [open, initial ]);

  const handleSave = async () => {
    if (form.nameAr.trim().length < 2 || form.nameEn.trim().length < 2) {
      toast.error('أدخل اسم التمرين بالعربي والإنجليزي');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nameAr: form.nameAr.trim(),
        nameEn: form.nameEn.trim(),
        muscleGroup: form.muscleGroup,
        imageStartUrl: form.imageStartUrl.trim() || null,
        imageEndUrl: form.imageEndUrl.trim() || null,
        videoUrl: form.videoUrl.trim() || null,
      };
      if (initial) {
        const updated = await api.patch<LibraryCardExercise>(`/exercises-library/${initial.id}`, payload);
        toast.success('تم حفظ تعديلات التمرين');
        onSaved(updated, false);
      } else {
        const created = await api.post<LibraryCardExercise>('/exercises-library', payload);
        toast.success('تمت إضافة التمرين إلى المكتبة');
        onSaved(created, true);
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ التمرين');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? 'تعديل تمرين' : 'إضافة تمرين للمكتبة'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="font-semibold">الاسم بالعربي *</Label>
              <Input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} className="h-10 rounded-lg" placeholder="ضغط صدر بالبار" />
            </div>
            <div className="space-y-1.5">
              <Label className="font-semibold">الاسم بالإنجليزي *</Label>
              <Input value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="h-10 rounded-lg" dir="ltr" placeholder="Barbell Bench Press" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="font-semibold">مجموعة العضلات</Label>
            <select
              value={form.muscleGroup}
              onChange={(e) => setForm({ ...form, muscleGroup: e.target.value })}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              {MUSCLE_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="font-semibold">صورة وضع البداية</Label>
              <Input value={form.imageStartUrl} onChange={(e) => setForm({ ...form, imageStartUrl: e.target.value })} className="h-10 rounded-lg" dir="ltr" placeholder="https://…" />
            </div>
            <div className="space-y-1.5">
              <Label className="font-semibold">صورة وضع النهاية</Label>
              <Input value={form.imageEndUrl} onChange={(e) => setForm({ ...form, imageEndUrl: e.target.value })} className="h-10 rounded-lg" dir="ltr" placeholder="https://…" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="font-semibold">رابط فيديو الشرح (اختياري)</Label>
            <Input value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} className="h-10 rounded-lg" dir="ltr" placeholder="https://…" />
          </div>
          <div className="flex gap-3 pt-1">
            <Button onClick={handleSave} disabled={saving} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
              {saving ? 'جاري الحفظ...' : initial ? 'حفظ التعديلات' : 'إضافة التمرين'}
            </Button>
            <Button onClick={() => onOpenChange(false)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
