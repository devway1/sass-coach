'use client';

/**
 * Admin: the ONE shared reference exercise library (spec item 18).
 * Imported from wger; the owner edits/adds/deactivates entries here, and may
 * grant appointed coaches the same right via «تطوير المكتبة» on the coaches
 * page. Coaches use these entries inside their plans — there are no copies.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { MUSCLE_GROUPS, muscleLabel, type LibraryExercise } from '@/components/dashboard/library-picker';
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
import { BookOpen, Pencil, Plus, Search } from 'lucide-react';

type Row = LibraryExercise & { isActive?: boolean };

const EMPTY_FORM = { nameAr: '', nameEn: '', muscleGroup: 'chest', imageStartUrl: '', imageEndUrl: '', videoUrl: '' };

export default function AdminExerciseLibraryPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const PAGE_SIZE = 100;

  const load = useCallback(async (q: string, g: string, p: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ all: '1', page: String(p), limit: String(PAGE_SIZE) });
      if (q.trim()) params.set('search', q.trim());
      if (g) params.set('muscleGroup', g);
      const res = await api.get<any>(`/exercises-library?${params.toString()}`);
      setItems(Array.isArray(res?.items) ? res.items : []);
      setTotal(res?.total ?? 0);
      setPages(res?.pages ?? 1);
      setPage(res?.page ?? p);
      setCanManage(!!res?.canManage);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { load('', '', 1); }, [load]);

  // A new search/filter always restarts from the first page.
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { setPage(1); load(search, group, 1); }, 350);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [search, group, load]);

  const goToPage = (p: number) => {
    const next = Math.min(Math.max(1, p), pages);
    if (next === page) return;
    setPage(next);
    load(search, group, next);
  };

  const openCreate = () => { setEditingId(null); setForm(EMPTY_FORM); setEditorOpen(true); };
  const openEdit = (ex: Row) => {
    setEditingId(ex.id);
    setForm({
      nameAr: ex.nameAr || '', nameEn: ex.nameEn || '', muscleGroup: ex.muscleGroup || 'chest',
      imageStartUrl: ex.imageStartUrl || '', imageEndUrl: ex.imageEndUrl || '', videoUrl: ex.videoUrl || '',
    });
    setEditorOpen(true);
  };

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
      if (editingId) {
        const updated = await api.patch<Row>(`/exercises-library/${editingId}`, payload);
        setItems((prev) => prev.map((x) => (x.id === editingId ? { ...x, ...updated } : x)));
        toast.success('تم حفظ تعديلات التمرين');
      } else {
        const created = await api.post<Row>('/exercises-library', payload);
        setItems((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        toast.success('تمت إضافة التمرين إلى المكتبة');
      }
      setEditorOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ التمرين');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ex: Row) => {
    try {
      const updated = await api.patch<Row>(`/exercises-library/${ex.id}`, { isActive: ex.isActive === false ? true : false });
      setItems((prev) => prev.map((x) => (x.id === ex.id ? { ...x, isActive: updated.isActive } : x)));
      toast.success(updated.isActive === false ? 'تم تعطيل التمرين' : 'تم تفعيل التمرين');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث التمرين');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-orange-500" />
              مكتبة التمارين المرجعية
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              مكتبة واحدة مشتركة لكل المدربين — {total} تمرين. التعديل هنا ينعكس على الجميع فوراً.
            </p>
            {loading && <div className="mt-2"><LoadingNote /></div>}
          </div>
          {canManage && (
            <Button onClick={openCreate} className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl">
              <Plus className="w-4 h-4 ml-1" />
              إضافة تمرين
            </Button>
          )}
        </div>

        {loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            تعذر تحميل المكتبة من الخادم — تحقق من الاتصال وحاول مجدداً.
          </div>
        )}

        <div className="flex gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالعربي أو الإنجليزي…"
              className="h-11 pr-9 rounded-xl"
            />
          </div>
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="h-11 rounded-xl border border-input bg-background px-3 text-sm"
            aria-label="تصفية حسب العضلة"
          >
            <option value="">كل العضلات</option>
            {MUSCLE_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>{g.label}</option>
            ))}
          </select>
        </div>

        {!loading && items.length === 0 && !loadError && (
          <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center">
            <p className="font-bold text-foreground mb-1">لا توجد تمارين مطابقة</p>
            <p className="text-sm text-muted-foreground">جرّب بحثاً آخر أو أضف تمريناً جديداً للمكتبة.</p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((ex) => (
            <div key={ex.id} className={`bg-card border border-border rounded-2xl overflow-hidden ${ex.isActive === false ? 'opacity-60' : ''}`}>
              <div className="aspect-[4/3] bg-secondary/40 flex items-center justify-center overflow-hidden">
                {ex.imageStartUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ex.imageStartUrl} alt={ex.nameAr} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <span className="text-3xl">🏋️</span>
                )}
              </div>
              <div className="p-3 space-y-2">
                <div>
                  <p className="font-bold text-foreground text-sm leading-tight">{ex.nameAr}</p>
                  <p className="text-[11px] text-muted-foreground" dir="ltr">{ex.nameEn}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="secondary" className="text-[11px]">{muscleLabel(ex.muscleGroup)}</Badge>
                  {ex.isActive === false && <Badge className="text-[11px] bg-red-500/15 text-red-600 dark:text-red-400">معطّل</Badge>}
                  {ex.videoUrl && <Badge variant="outline" className="text-[11px]">فيديو</Badge>}
                </div>
                {canManage && (
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs flex-1" onClick={() => openEdit(ex)}>
                      <Pencil className="w-3.5 h-3.5 ml-1" />
                      تعديل
                    </Button>
                    <Button size="sm" variant="ghost" className="rounded-lg h-8 text-xs" onClick={() => handleToggleActive(ex)}>
                      {ex.isActive === false ? 'تفعيل' : 'تعطيل'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Pagination — the endpoint reports the true total; every exercise
            in the library is reachable page by page. */}
        {pages > 1 && (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-muted-foreground">
              صفحة {page} من {pages} — إجمالي {total} تمرين
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="rounded-lg" disabled={page <= 1 || loading} onClick={() => goToPage(page - 1)}>
                السابق
              </Button>
              <Button variant="outline" size="sm" className="rounded-lg" disabled={page >= pages || loading} onClick={() => goToPage(page + 1)}>
                التالي
              </Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'تعديل تمرين' : 'إضافة تمرين للمكتبة'}</DialogTitle>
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
                {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة التمرين'}
              </Button>
              <Button onClick={() => setEditorOpen(false)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
