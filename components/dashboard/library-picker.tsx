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
import { useEffect, useRef, useState } from 'react';
import { api, uploadDocument } from '@/lib/api';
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
import { BookOpen, FileText, Loader2, Search, Trash2, Upload } from 'lucide-react';

export const MUSCLE_GROUPS: { value: string; label: string }[] = [
  { value: 'chest', label: 'الصدر' },
  { value: 'back', label: 'الظهر' },
  { value: 'arms', label: 'الذراعان' },
  { value: 'legs', label: 'الأرجل' },
  { value: 'shoulders', label: 'الأكتاف' },
  { value: 'abs', label: 'البطن' },
];

export function muscleLabel(v: string): string {
  return MUSCLE_GROUPS.find((g) => g.value === v)?.label || v;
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
  const [items, setItems] = useState<LibraryExercise[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (group) params.set('muscleGroup', group);
        const res = await api.get<any>(`/exercises-library?${params.toString()}`);
        const rows = Array.isArray(res?.items) ? res.items : Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setItems(rows.slice(0, 60));
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [open, search, group]);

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
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => { onPick(ex); onOpenChange(false); }}
                  className="text-right border border-border rounded-xl overflow-hidden bg-secondary/20 hover:border-orange-500/60 hover:ring-1 hover:ring-orange-500/30 transition-all"
                >
                  <div className="aspect-[4/3] bg-secondary flex items-center justify-center overflow-hidden">
                    {ex.imageStartUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ex.imageStartUrl} alt={ex.nameAr} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <span className="text-2xl">🏋️</span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-sm font-bold text-foreground leading-tight">{ex.nameAr}</p>
                    {ex.nameAr !== ex.nameEn && (
                      <p className="text-[11px] text-muted-foreground" dir="ltr">{ex.nameEn}</p>
                    )}
                    <p className="text-[11px] text-orange-600 dark:text-orange-400 font-semibold mt-1">{muscleLabel(ex.muscleGroup)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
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
