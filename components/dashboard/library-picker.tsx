'use client';

/**
 * Shared coach-side building blocks (spec item 18 + batch E):
 * - LibraryExercisePicker: search the ONE shared reference library
 *   (/exercises-library) by Arabic/English name + muscle group; picking an
 *   exercise hands the builder its names + image so the plan exercise is
 *   pre-filled (the coach can still override the image per plan).
 * - PdfPlanField: attach/replace/remove a PDF version of a plan
 *   (POST /uploads/document → pdfUrl on the plan).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, uploadDocument } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BookOpen, FileText, Loader2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { ConfirmDeleteDialog } from '@/components/dashboard/api-feedback';
import {
  LibraryExerciseCard,
  LibraryExerciseEditorDialog,
  type LibraryCardExercise,
} from '@/components/dashboard/library-card';

// Shared library constants/type now live in library-card (the card spec
// component); re-exported here so existing imports keep working.
export { MUSCLE_GROUPS, muscleLabel, type LibraryExercise } from '@/components/dashboard/library-card';
import { MUSCLE_GROUPS, type LibraryExercise } from '@/components/dashboard/library-card';

export function LibraryExercisePicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onPick: (ex: LibraryExercise) => void;
}) {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [items, setItems] = useState<LibraryCardExercise[]>([]);
  const [loading, setLoading] = useState(false);
  // Library-write permission of the CURRENT user (admin, or coach with
  // «تطوير المكتبة») as reported by the list endpoint. Only then do the
  // cards offer edit/delete — the picker otherwise stays select-only.
  const [canManage, setCanManage] = useState(false);
  const [editing, setEditing] = useState<LibraryCardExercise | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LibraryCardExercise | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (group) params.set('muscleGroup', group);
      const res = await api.get<any>(`/exercises-library?${params.toString()}`);
      const rows = Array.isArray(res?.items) ? res.items : Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setItems(rows.slice(0, 60));
      setCanManage(!!res?.canManage);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, group]);

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(runSearch, 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [open, runSearch]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/exercises-library/${deleteTarget.id}`);
      setItems((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      toast.success('تم حذف التمرين من المكتبة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف التمرين');
    }
    setDeleteTarget(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-orange-500" />
            اختيار تمرين من المكتبة
          </DialogTitle>
        </DialogHeader>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالعربي أو الإنجليزي… مثال: ضغط أو Bench"
              className="h-10 pr-9 rounded-xl"
            />
          </div>
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
            aria-label="مجموعة العضلات"
          >
            <option value="">كل العضلات</option>
            {MUSCLE_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>{g.label}</option>
            ))}
          </select>
          {canManage && (
            <Button
              type="button"
              className="h-10 rounded-xl bg-orange-500 hover:bg-orange-600 text-white shrink-0"
              onClick={() => { setEditing(null); setEditorOpen(true); }}
            >
              <Plus className="w-4 h-4 ml-1" />
              إضافة تمرين
            </Button>
          )}
        </div>
        <div className="max-h-[50vh] overflow-y-auto">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> جاري البحث في المكتبة…
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              لا توجد تمارين مطابقة — جرّب كلمة بحث أخرى أو أضف التمرين يدوياً كتمرين مخصص.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {items.map((ex) => (
                <LibraryExerciseCard
                  key={ex.id}
                  ex={ex}
                  canManage={canManage}
                  onPick={(picked) => { onPick(picked); onOpenChange(false); }}
                  onEdit={(target) => { setEditing(target); setEditorOpen(true); }}
                  onDelete={(target) => setDeleteTarget(target)}
                />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
      <LibraryExerciseEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        initial={editing}
        onSaved={(saved, isNew) => {
          setItems((prev) =>
            isNew ? [saved, ...prev] : prev.map((x) => (x.id === saved.id ? { ...x, ...saved } : x))
          );
          setEditing(null);
        }}
      />
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف التمرين من المكتبة"
        description={`هل أنت متأكد من حذف «${deleteTarget?.nameAr || ''}» من المكتبة المرجعية؟ (حذف ناعم: سيُعطَّل ولن يظهر للمدربين)`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Dialog>
  );
}

export function PdfPlanField({
  pdfUrl,
  onChange,
  label = 'نسخة PDF من الخطة (اختياري)',
}: {
  pdfUrl: string;
  onChange: (url: string) => void;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setUploading(true);
    try {
      const res = await uploadDocument(f);
      onChange(res.url);
      toast.success('تم رفع ملف PDF');
    } catch (e: any) {
      toast.error(e?.message || 'تعذر رفع الملف');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <Label className="font-semibold">{label}</Label>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        aria-label="رفع ملف الخطة"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {pdfUrl ? (
        <div className="flex items-center gap-2 flex-wrap">
          <a href={pdfUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline">
            <FileText className="w-4 h-4" />
            الملف المرفوع حالياً
          </a>
          <Button type="button" size="sm" variant="outline" className="rounded-lg h-8 text-xs" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 ml-1" />}
            استبدال
          </Button>
          <Button type="button" size="sm" variant="ghost" className="rounded-lg h-8 text-xs text-destructive" onClick={() => onChange('')}>
            <Trash2 className="w-3.5 h-3.5 ml-1" />
            إزالة
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="rounded-xl w-full" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Upload className="w-4 h-4 ml-1" />}
          {uploading ? 'جاري الرفع…' : 'رفع خطة PDF جاهزة بدل البناء اليدوي'}
        </Button>
      )}
      <p className="text-[11px] text-muted-foreground">لو رفعت ملفاً، سيراه المتدرب داخل صفحته مع زر تحميل — ويمكنك أيضاً إبقاء الخطة المنظمة كما هي.</p>
    </div>
  );
}
