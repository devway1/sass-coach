'use client';

/**
 * The ONE shared reference exercise library (spec item 18) — a single
 * manager component rendered IDENTICALLY in the owner's dashboard and in
 * a coach's dashboard when the owner grants him «تطوير المكتبة»
 * (canDevelopLibrary). Imported from wger; edits/adds/deactivations here
 * reflect on everyone immediately. There are no per-coach copies.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, ErrorBanner } from '@/components/dashboard/api-feedback';
import { CardGridSkeleton } from '@/components/dashboard/skeletons';
import { MUSCLE_GROUPS, type LibraryExercise } from '@/components/dashboard/library-picker';
import {
  LibraryExerciseCard,
  LibraryExerciseEditorDialog,
  type LibraryCardExercise,
} from '@/components/dashboard/library-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BookOpen, Plus, Search } from 'lucide-react';

type Row = LibraryExercise & { isActive?: boolean };

export function ExerciseLibraryManager() {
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
  const [editingEx, setEditingEx] = useState<Row | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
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
  // Skip the mount run — the initial load above already fetched page 1
  // (running both fired the same request twice).
  const firstFilterRun = useRef(true);
  useEffect(() => {
    if (firstFilterRun.current) { firstFilterRun.current = false; return; }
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

  const openCreate = () => { setEditingEx(null); setEditorOpen(true); };
  const openEdit = (ex: Row) => { setEditingEx(ex); setEditorOpen(true); };

  const handleSaved = (saved: LibraryCardExercise, isNew: boolean) => {
    if (isNew) {
      setItems((prev) => [saved as Row, ...prev]);
      setTotal((t) => t + 1);
    } else {
      setItems((prev) => prev.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)));
    }
    setEditingEx(null);
  };

  // The backend DELETE is a soft delete (isActive=false): the row stays
  // listed here with its «معطّل» badge and can be re-activated.
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/exercises-library/${deleteTarget.id}`);
      setItems((prev) => prev.map((x) => (x.id === deleteTarget.id ? { ...x, isActive: false } : x)));
      toast.success('تم حذف التمرين من المكتبة (تعطيله)');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف التمرين');
    }
    setDeleteTarget(null);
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
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <BookOpen className="w-6 h-6 text-orange-500" />
              مكتبة التمارين المرجعية
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              مكتبة واحدة مشتركة لكل المدربين — {total} تمرين. التعديل هنا ينعكس على الجميع فوراً.
            </p>
          </div>
          {canManage && (
            <Button onClick={openCreate} className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl">
              <Plus className="w-4 h-4 ml-1" />
              إضافة تمرين
            </Button>
          )}
        </div>

        {loadError && (
          <ErrorBanner message="تعذر تحميل المكتبة من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={() => load(search, group, page)} />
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

        {loading && items.length === 0 && (
          <CardGridSkeleton count={8} className="grid-cols-2 md:grid-cols-3 xl:grid-cols-4" />
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((ex) => (
            <LibraryExerciseCard
              key={ex.id}
              ex={ex}
              canManage={canManage}
              onEdit={openEdit}
              onDelete={(target) => setDeleteTarget(target)}
              onToggleActive={handleToggleActive}
            />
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

      <LibraryExerciseEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        initial={editingEx}
        onSaved={handleSaved}
      />
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف التمرين من المكتبة"
        description={`هل أنت متأكد من حذف «${deleteTarget?.nameAr || ''}»؟ (حذف ناعم: سيُعطَّل التمرين ويمكن إعادة تفعيله لاحقاً)`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
