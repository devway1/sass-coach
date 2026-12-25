'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, ErrorBanner } from '@/components/dashboard/api-feedback';
import { CardGridSkeleton } from '@/components/dashboard/skeletons';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { PdfPlanField } from '@/components/dashboard/library-picker';
import { Utensils, Search, Plus, MoreVertical, Calendar, Apple, Trash2, Pencil, Clock, Copy, GripVertical, ChevronUp, ChevronDown, Eye } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/* ---------------------------------- types --------------------------------- */

type PlanStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

type PlanRow = {
  id: string;
  title: string;
  traineeId: string;
  client: string;
  status: PlanStatus;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  meals: number;
  createdAt: string;
};

type TraineeOption = { id: string; name: string };

type FoodDraft = {
  name: string;
  quantity: string;
  unit: string;
  calories: string;
  proteinG: string;
  carbsG: string;
  fatsG: string;
};

type MealDraft = {
  name: string;
  time: string;
  foods: FoodDraft[];
};

type PlanForm = {
  title: string;
  description: string;
  traineeId: string;
  status: PlanStatus;
  startDate: string;
  endDate: string;
  pdfUrl: string;
};

const STATUS_LABELS: Record<PlanStatus, string> = {
  DRAFT: 'مسودة',
  ACTIVE: 'نشطة',
  ARCHIVED: 'مؤرشفة',
};

const STATUS_BADGE: Record<PlanStatus, string> = {
  DRAFT: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
  ACTIVE: 'bg-green-500/20 text-green-700 dark:text-green-400',
  ARCHIVED: 'bg-secondary text-muted-foreground',
};

const FOOD_UNITS = ['جم', 'مل', 'قطعة', 'حبة', 'ملعقة', 'ملعقة صغيرة', 'كوب', 'شريحة', 'علبة'];

/* --------------------------------- helpers -------------------------------- */

const num = (v: string): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const emptyFood = (): FoodDraft => ({
  name: '', quantity: '1', unit: 'جم', calories: '', proteinG: '', carbsG: '', fatsG: '',
});

const emptyMeal = (name = ''): MealDraft => ({ name, time: '', foods: [emptyFood()] });

function mealTotals(meal: MealDraft) {
  return meal.foods.reduce(
    (acc, f) => ({
      calories: acc.calories + num(f.calories),
      proteinG: acc.proteinG + num(f.proteinG),
      carbsG: acc.carbsG + num(f.carbsG),
      fatsG: acc.fatsG + num(f.fatsG),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 }
  );
}

function mapPlan(p: any): PlanRow {
  return {
    id: p.id,
    title: p.title,
    traineeId: p.traineeId || p.trainee?.id || '',
    client: p.trainee?.fullName || '',
    status: (p.status as PlanStatus) || 'ACTIVE',
    calories: p.totalCalories ?? 0,
    protein: p.proteinG ?? 0,
    carbs: p.carbsG ?? 0,
    fats: p.fatsG ?? 0,
    meals: p.meals?.length ?? 0,
    createdAt: (p.createdAt || '').slice(0, 10),
  };
}

/** Map a full API plan (GET /nutrition-plans/:id) into editor drafts. */
function planToDrafts(p: any): { form: PlanForm; meals: MealDraft[] } {
  return {
    form: {
      title: p.title || '',
      description: p.description || '',
      traineeId: p.traineeId || p.trainee?.id || '',
      status: (p.status as PlanStatus) || 'ACTIVE',
      startDate: (p.startDate || '').slice(0, 10),
      endDate: (p.endDate || '').slice(0, 10),
      pdfUrl: p.pdfUrl || '',
    },
    meals: (p.meals || []).map((m: any) => ({
      name: m.name || '',
      time: m.time || '',
      foods: (m.foods || []).map((f: any) => ({
        name: f.name || '',
        quantity: String(f.quantity ?? 1),
        unit: f.unit || 'جم',
        calories: f.calories != null ? String(f.calories) : '',
        proteinG: f.proteinG != null ? String(f.proteinG) : '',
        carbsG: f.carbsG != null ? String(f.carbsG) : '',
        fatsG: f.fatsG != null ? String(f.fatsG) : '',
      })),
    })),
  };
}

const selectCls =
  'w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground text-sm';
const numInputCls = 'rounded-lg h-9 px-2 text-sm';

/* ---------------------------------- page ---------------------------------- */

export default function CoachNutritionPlansPage() {
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PlanRow | null>(null);
  const [dupTarget, setDupTarget] = useState<PlanRow | null>(null);
  const [dupTraineeId, setDupTraineeId] = useState('');
  const [duplicating, setDuplicating] = useState(false);
  // Drag-reorder: meals, and foods inside a meal (grip-armed; ↑/↓ for touch).
  const mealDragRef = useRef<number | null>(null);
  const [mealDragArm, setMealDragArm] = useState<number | null>(null);
  const [mealDragOver, setMealDragOver] = useState<number | null>(null);
  const foodDragRef = useRef<{ meal: number; idx: number } | null>(null);
  const [foodDragArm, setFoodDragArm] = useState<string | null>(null);
  const [foodDragOver, setFoodDragOver] = useState<string | null>(null);
  const [trainees, setTrainees] = useState<TraineeOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorLoading, setEditorLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PlanForm>({
    title: '', description: '', traineeId: '', status: 'ACTIVE', startDate: '', endDate: '', pdfUrl: '',
  });
  const [meals, setMeals] = useState<MealDraft[]>([emptyMeal('الإفطار')]);

  const loadPlans = async () => {
    const data = await api.get<any>('/nutrition-plans');
    const items = Array.isArray(data) ? data : data?.items || [];
    setPlans(items.map(mapPlan));
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/nutrition-plans');
        const items = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled) setPlans(items.map(mapPlan));
      } catch {
        if (!cancelled) setLoadError('تعذر تحميل الخطط الغذائية من الخادم.');
      }
      try {
        const list = await api.get<any>('/coaches/me/trainees');
        const items = Array.isArray(list) ? list : list?.items || [];
        if (!cancelled) setTrainees(items.map((u: any) => ({ id: u.id, name: u.fullName })));
      } catch { /* trainee select stays empty */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filteredPlans = plans.filter(
    (plan) => plan.title.includes(searchQuery) || plan.client.includes(searchQuery)
  );

  const totals = useMemo(
    () =>
      meals.reduce(
        (acc, m) => {
          const t = mealTotals(m);
          return {
            calories: acc.calories + t.calories,
            proteinG: acc.proteinG + t.proteinG,
            carbsG: acc.carbsG + t.carbsG,
            fatsG: acc.fatsG + t.fatsG,
          };
        },
        { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 }
      ),
    [meals]
  );

  /* ------------------------------ editor logic ----------------------------- */

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: '', description: '', traineeId: '', status: 'ACTIVE', startDate: '', endDate: '', pdfUrl: '' });
    setMeals([emptyMeal('الإفطار')]);
    setEditorOpen(true);
  };

  const openEdit = async (plan: PlanRow) => {
    setEditorLoading(true);
    try {
      const full = await api.get<any>(`/nutrition-plans/${plan.id}`);
      const { form: f, meals: m } = planToDrafts(full);
      setForm(f);
      setMeals(m.length ? m : [emptyMeal('الإفطار')]);
      setEditingId(plan.id);
      setEditorOpen(true);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل الخطة للتعديل');
    } finally {
      setEditorLoading(false);
    }
  };

  // Deep-link: ?trainee=<traineeId> (from the trainee directory / details
  // page «إنشاء خطة») opens the create editor with that trainee preselected.
  const traineeLinkHandled = useRef(false);
  useEffect(() => {
    if (traineeLinkHandled.current) return;
    const t = new URLSearchParams(window.location.search).get('trainee');
    if (t && trainees.some((x) => x.id === t)) {
      traineeLinkHandled.current = true;
      openCreate();
      setForm((f) => ({ ...f, traineeId: t }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainees]);

  // Deep-link: ?edit=<planId> (from the trainee review page's «خطط المتدرب»
  // section) opens that plan directly in this editor — same openEdit flow
  // the list's «تعديل» button uses (it only needs the plan id).
  useEffect(() => {
    const editId = new URLSearchParams(window.location.search).get('edit');
    if (editId) { void openEdit({ id: editId } as PlanRow); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateMeal = (idx: number, patch: Partial<MealDraft>) =>
    setMeals((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));

  const updateFood = (mealIdx: number, foodIdx: number, patch: Partial<FoodDraft>) =>
    setMeals((prev) =>
      prev.map((m, i) =>
        i === mealIdx
          ? { ...m, foods: m.foods.map((f, j) => (j === foodIdx ? { ...f, ...patch } : f)) }
          : m
      )
    );

  const moveMeal = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    setMeals((prev) => {
      if (to >= prev.length) return prev;
      const arr = [...prev];
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      return arr;
    });
  };

  const moveFood = (mealIdx: number, from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    setMeals((prev) =>
      prev.map((m, i) => {
        if (i !== mealIdx || to >= m.foods.length) return m;
        const arr = [...m.foods];
        const [item] = arr.splice(from, 1);
        arr.splice(to, 0, item);
        return { ...m, foods: arr };
      })
    );
  };

  const handleDuplicate = async () => {
    if (!dupTarget || !dupTraineeId) return;
    setDuplicating(true);
    try {
      const created = await api.post<any>(`/nutrition-plans/${dupTarget.id}/duplicate`, { traineeId: dupTraineeId });
      const row = mapPlan(created);
      setPlans((prev) => [row, ...prev]);
      setDupTarget(null);
      setDupTraineeId('');
      toast.success('تم نسخ الخطة كمسودة للمتدرب الجديد — عدّل فيها ثم اضغط «إظهار الخطة للمتدرب»');
      void openEdit(row);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر نسخ الخطة');
    } finally {
      setDuplicating(false);
    }
  };

  const handleSave = async (statusOverride?: PlanStatus) => {
    if (form.title.trim().length < 2) { toast.error('أدخل اسم الخطة (حرفان على الأقل)'); return; }
    if (!editingId && !form.traineeId) { toast.error('اختر المتدرب'); return; }

    const mealsPayload = meals
      .filter((m) => m.name.trim())
      .map((m, i) => {
        const t = mealTotals(m);
        return {
          name: m.name.trim(),
          time: m.time.trim() || undefined,
          calories: Math.round(t.calories),
          proteinG: Math.round(t.proteinG * 10) / 10,
          carbsG: Math.round(t.carbsG * 10) / 10,
          fatsG: Math.round(t.fatsG * 10) / 10,
          sortOrder: i,
          foods: m.foods
            .filter((f) => f.name.trim())
            .map((f) => ({
              name: f.name.trim(),
              quantity: num(f.quantity) || 1,
              unit: f.unit || 'جم',
              calories: Math.round(num(f.calories)),
              proteinG: num(f.proteinG),
              carbsG: num(f.carbsG),
              fatsG: num(f.fatsG),
            })),
        };
      });

    const payload: Record<string, unknown> = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      status: statusOverride ?? form.status,
      totalCalories: Math.round(totals.calories),
      proteinG: Math.round(totals.proteinG * 10) / 10,
      carbsG: Math.round(totals.carbsG * 10) / 10,
      fatsG: Math.round(totals.fatsG * 10) / 10,
      meals: mealsPayload,
    };
    payload.pdfUrl = form.pdfUrl || null;
    if (form.startDate) payload.startDate = new Date(form.startDate).toISOString();
    if (form.endDate) payload.endDate = new Date(form.endDate).toISOString();
    if (!editingId) payload.traineeId = form.traineeId;

    setSaving(true);
    try {
      if (editingId) {
        const updated = await api.patch<any>(`/nutrition-plans/${editingId}`, payload);
        setPlans((prev) => prev.map((p) => (p.id === editingId ? mapPlan(updated) : p)));
        if (statusOverride) setForm((f) => ({ ...f, status: statusOverride }));
        toast.success(statusOverride === 'ACTIVE' ? 'تم نشر الخطة — أصبحت ظاهرة للمتدرب الآن' : 'تم حفظ تعديلات الخطة الغذائية');
      } else {
        const created = await api.post<any>('/nutrition-plans', payload);
        setPlans((prev) => [mapPlan(created), ...prev]);
        toast.success('تم إنشاء الخطة الغذائية');
      }
      setEditorOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ الخطة');
      try { await loadPlans(); } catch { /* keep current list */ }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/nutrition-plans/${deleteTarget.id}`);
      toast.success('تم حذف الخطة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الخطة');
      setDeleteTarget(null);
      return;
    }
    setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  /* --------------------------------- render -------------------------------- */

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Utensils className="w-6 h-6 text-orange-500" />
              الأنظمة الغذائية
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد الخطط: {plans.length}</p>
          </div>
          <Button onClick={openCreate} className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
            <Plus className="w-4 h-4 ml-2" />
            خطة جديدة
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الخطط</p>
            <p className="text-2xl font-black text-foreground">{loading ? '—' : (plans.length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">خطط نشطة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{loading ? '—' : (plans.filter(p => p.status === 'ACTIVE').length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">متوسط السعرات</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">
              {plans.length ? Math.round(plans.reduce((sum, p) => sum + p.calories, 0) / plans.length) : 0}
            </p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">متوسط البروتين</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
              {plans.length ? Math.round(plans.reduce((sum, p) => sum + p.protein, 0) / plans.length) : 0}g
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن خطة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-4 pr-10 rounded-xl"
          />
        </div>

        {/* Plans Grid */}
        {loadError && !loading && <ErrorBanner message={loadError} onRetry={loadPlans} />}
        {loading && <CardGridSkeleton count={6} />}
        {!loading && !loadError && filteredPlans.length === 0 && (
          <div className="border border-dashed border-border rounded-2xl py-12 text-center text-sm text-muted-foreground">
            {plans.length === 0 ? 'لا توجد خطط غذائية بعد — أنشئ أول خطة من زر «خطة جديدة»' : 'لا توجد نتائج مطابقة للبحث'}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.map((plan) => (
            <div key={plan.id} className="bg-card border border-border rounded-2xl p-6 hover:border-orange-300 transition-all">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-foreground">{plan.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{plan.client}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="rounded-lg">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => openEdit(plan)}>
                      <Pencil className="w-4 h-4 ml-2" /> تعديل
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => { setDupTarget(plan); setDupTraineeId(''); }}>
                      <Copy className="w-4 h-4 ml-2" /> نسخ لمتدرب آخر
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(plan)}>
                      <Trash2 className="w-4 h-4 ml-2" /> حذف
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Status */}
              <div className="mb-4">
                <Badge className={STATUS_BADGE[plan.status]}>{STATUS_LABELS[plan.status]}</Badge>
              </div>

              {/* Macros */}
              <div className="space-y-3 mb-4 pb-4 border-b border-border">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">السعرات الحرارية</span>
                  <span className="font-bold text-foreground">{plan.calories}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">البروتين</span>
                  <span className="font-bold text-orange-600 dark:text-orange-400">{plan.protein}g</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">الكربوهيدرات</span>
                  <span className="font-bold text-green-600 dark:text-green-400">{plan.carbs}g</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">الدهون</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">{plan.fats}g</span>
                </div>
              </div>

              {/* Details */}
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                <span className="flex items-center gap-1">
                  <Apple className="w-3.5 h-3.5" />
                  {plan.meals} وجبات
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {plan.createdAt}
                </span>
              </div>

              {/* Action */}
              <Button
                onClick={() => openEdit(plan)}
                disabled={editorLoading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm"
              >
                <Pencil className="w-4 h-4 ml-2" />
                تعديل الخطة
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------ Plan builder ------------------------------ */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="rounded-2xl max-w-4xl w-[95vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'تعديل الخطة الغذائية' : 'إنشاء خطة غذائية جديدة'}</DialogTitle>
            <DialogDescription>
              صمّم الوجبات والأطعمة — تُحسب سعرات وماكروز كل وجبة والخطة تلقائياً من الأطعمة.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {/* Plan fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="np-title" className="text-sm font-medium">اسم الخطة</Label>
                <Input
                  id="np-title"
                  placeholder="مثال: خطة حرق الدهون — 2200 سعرة"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="np-trainee" className="text-sm font-medium">المتدرب</Label>
                <select
                  id="np-trainee"
                  value={form.traineeId}
                  disabled={!!editingId}
                  onChange={(e) => setForm({ ...form, traineeId: e.target.value })}
                  className={`${selectCls} disabled:opacity-60`}
                >
                  <option value="">-- اختر متدرب --</option>
                  {trainees.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                {editingId ? (
                  <p className="text-xs text-muted-foreground">لا يمكن تغيير المتدرب بعد إنشاء الخطة.</p>
                ) : trainees.length === 0 ? (
                  <p className="text-xs text-muted-foreground">لا يوجد متدربون مرتبطون بك بعد.</p>
                ) : null}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="np-desc" className="text-sm font-medium">الوصف (اختياري)</Label>
                <Textarea
                  id="np-desc"
                  placeholder="ملاحظات المدرب حول الخطة، هدفها، أو إرشادات الالتزام..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="rounded-lg"
                  rows={2}
                />
              </div>
              <div className="md:col-span-2">
                <PdfPlanField pdfUrl={form.pdfUrl} onChange={(url) => setForm({ ...form, pdfUrl: url })} label="نسخة PDF من الخطة الغذائية (اختياري)" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="np-status" className="text-sm font-medium">الحالة</Label>
                <select
                  id="np-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as PlanStatus })}
                  className={selectCls}
                >
                  <option value="DRAFT">مسودة</option>
                  <option value="ACTIVE">نشطة</option>
                  <option value="ARCHIVED">مؤرشفة</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="np-start" className="text-sm font-medium">تاريخ البدء</Label>
                  <Input
                    id="np-start"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="np-end" className="text-sm font-medium">تاريخ الانتهاء</Label>
                  <Input
                    id="np-end"
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Meals builder */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-bold">الوجبات والأطعمة</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => setMeals((prev) => [...prev, emptyMeal()])}
                >
                  <Plus className="w-3.5 h-3.5 ml-1" /> إضافة وجبة
                </Button>
              </div>

              {meals.map((meal, mi) => {
                const mt = mealTotals(meal);
                return (
                  <div
                    key={mi}
                    draggable={mealDragArm === mi}
                    onDragStart={(e) => { mealDragRef.current = mi; e.dataTransfer.effectAllowed = 'move'; }}
                    onDragOver={(e) => { e.preventDefault(); if (mealDragRef.current !== null) setMealDragOver(mi); }}
                    onDrop={(e) => { e.preventDefault(); if (mealDragRef.current !== null) moveMeal(mealDragRef.current, mi); mealDragRef.current = null; setMealDragOver(null); setMealDragArm(null); }}
                    onDragEnd={() => { mealDragRef.current = null; setMealDragOver(null); setMealDragArm(null); }}
                    className={`border rounded-2xl p-4 space-y-3 bg-secondary/20 ${mealDragOver === mi ? 'border-orange-500' : 'border-border'}`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex flex-col shrink-0">
                        <button type="button" className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none" onClick={() => moveMeal(mi, mi - 1)} disabled={mi === 0} title="نقل الوجبة لأعلى"><ChevronUp className="w-3.5 h-3.5" /></button>
                        <button type="button" className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none" onClick={() => moveMeal(mi, mi + 1)} disabled={mi === meals.length - 1} title="نقل الوجبة لأسفل"><ChevronDown className="w-3.5 h-3.5" /></button>
                      </div>
                      <button
                        type="button"
                        className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
                        onMouseDown={() => setMealDragArm(mi)}
                        title="اسحب لإعادة ترتيب الوجبة"
                      >
                        <GripVertical className="w-4 h-4" />
                      </button>
                      <Input
                        placeholder="اسم الوجبة (مثال: الإفطار)"
                        value={meal.name}
                        onChange={(e) => updateMeal(mi, { name: e.target.value })}
                        className="rounded-lg flex-1 min-w-[140px]"
                      />
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <Input
                          type="time"
                          value={meal.time}
                          onChange={(e) => updateMeal(mi, { time: e.target.value })}
                          className="rounded-lg w-32"
                        />
                      </div>
                      {meals.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-lg h-9 w-9 p-0 shrink-0"
                          onClick={() => setMeals((prev) => prev.filter((_, i) => i !== mi))}
                          title="حذف الوجبة"
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>

                    {/* Foods */}
                    <div className="space-y-2">
                      <div className="hidden md:grid grid-cols-[1fr_70px_92px_76px_76px_76px_76px_36px] gap-2 text-[11px] text-muted-foreground px-1">
                        <span>الطعام</span><span>الكمية</span><span>الوحدة</span>
                        <span>سعرات</span><span>بروتين</span><span>كارب</span><span>دهون</span><span />
                      </div>
                      {meal.foods.map((food, fi) => (
                        <div
                          key={fi}
                          draggable={foodDragArm === `${mi}:${fi}`}
                          onDragStart={(e) => { e.stopPropagation(); foodDragRef.current = { meal: mi, idx: fi }; e.dataTransfer.effectAllowed = 'move'; }}
                          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); if (foodDragRef.current?.meal === mi) setFoodDragOver(`${mi}:${fi}`); }}
                          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const src = foodDragRef.current; if (src && src.meal === mi) moveFood(mi, src.idx, fi); foodDragRef.current = null; setFoodDragOver(null); setFoodDragArm(null); }}
                          onDragEnd={() => { foodDragRef.current = null; setFoodDragOver(null); setFoodDragArm(null); }}
                          className={`grid grid-cols-2 md:grid-cols-[1fr_70px_92px_76px_76px_76px_76px_36px] gap-2 items-center rounded-lg ${foodDragOver === `${mi}:${fi}` ? 'outline outline-1 outline-orange-500' : ''}`}
                        >
                          <div className="flex items-center gap-1 col-span-2 md:col-span-1">
                            <div className="flex flex-col shrink-0">
                              <button type="button" className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none" onClick={() => moveFood(mi, fi, fi - 1)} disabled={fi === 0} title="نقل الطعام لأعلى"><ChevronUp className="w-3 h-3" /></button>
                              <button type="button" className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none" onClick={() => moveFood(mi, fi, fi + 1)} disabled={fi === meal.foods.length - 1} title="نقل الطعام لأسفل"><ChevronDown className="w-3 h-3" /></button>
                            </div>
                            <button
                              type="button"
                              className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
                              onMouseDown={() => setFoodDragArm(`${mi}:${fi}`)}
                              title="اسحب لإعادة ترتيب الطعام"
                            >
                              <GripVertical className="w-3.5 h-3.5" />
                            </button>
                            <Input
                              placeholder="اسم الطعام (مثال: صدر دجاج مشوي)"
                              value={food.name}
                              onChange={(e) => updateFood(mi, fi, { name: e.target.value })}
                              className={numInputCls + ' flex-1'}
                            />
                          </div>
                          <Input
                            type="number" min="0" step="any" placeholder="الكمية"
                            value={food.quantity}
                            onChange={(e) => updateFood(mi, fi, { quantity: e.target.value })}
                            className={numInputCls}
                          />
                          <select
                            value={food.unit}
                            onChange={(e) => updateFood(mi, fi, { unit: e.target.value })}
                            className="px-2 py-2 border border-border rounded-lg bg-card text-foreground text-sm h-9"
                          >
                            {!FOOD_UNITS.includes(food.unit) && food.unit && (
                              <option value={food.unit}>{food.unit}</option>
                            )}
                            {FOOD_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                          <Input
                            type="number" min="0" placeholder="سعرات"
                            value={food.calories}
                            onChange={(e) => updateFood(mi, fi, { calories: e.target.value })}
                            className={numInputCls}
                          />
                          <Input
                            type="number" min="0" step="any" placeholder="بروتين"
                            value={food.proteinG}
                            onChange={(e) => updateFood(mi, fi, { proteinG: e.target.value })}
                            className={numInputCls}
                          />
                          <Input
                            type="number" min="0" step="any" placeholder="كارب"
                            value={food.carbsG}
                            onChange={(e) => updateFood(mi, fi, { carbsG: e.target.value })}
                            className={numInputCls}
                          />
                          <Input
                            type="number" min="0" step="any" placeholder="دهون"
                            value={food.fatsG}
                            onChange={(e) => updateFood(mi, fi, { fatsG: e.target.value })}
                            className={numInputCls}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="rounded-lg h-9 w-9 p-0"
                            onClick={() =>
                              setMeals((prev) =>
                                prev.map((m, i) =>
                                  i === mi ? { ...m, foods: m.foods.filter((_, j) => j !== fi) } : m
                                )
                              )
                            }
                            title="حذف الطعام"
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={() =>
                          setMeals((prev) =>
                            prev.map((m, i) => (i === mi ? { ...m, foods: [...m.foods, emptyFood()] } : m))
                          )
                        }
                      >
                        <Plus className="w-3.5 h-3.5 ml-1" /> إضافة طعام
                      </Button>
                    </div>

                    {/* Meal auto totals */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold border-t border-border pt-2">
                      <span className="text-muted-foreground">إجمالي الوجبة:</span>
                      <span>{Math.round(mt.calories)} سعرة</span>
                      <span className="text-orange-600 dark:text-orange-400">بروتين {Math.round(mt.proteinG * 10) / 10}g</span>
                      <span className="text-green-600 dark:text-green-400">كارب {Math.round(mt.carbsG * 10) / 10}g</span>
                      <span className="text-blue-600 dark:text-blue-400">دهون {Math.round(mt.fatsG * 10) / 10}g</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Plan auto totals + actions */}
            <div className="sticky bottom-0 bg-card border border-border rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-bold">
                <span className="text-muted-foreground font-medium">إجمالي الخطة اليومي (محسوب تلقائياً):</span>
                <span>{Math.round(totals.calories)} سعرة</span>
                <span className="text-orange-600 dark:text-orange-400">بروتين {Math.round(totals.proteinG * 10) / 10}g</span>
                <span className="text-green-600 dark:text-green-400">كارب {Math.round(totals.carbsG * 10) / 10}g</span>
                <span className="text-blue-600 dark:text-blue-400">دهون {Math.round(totals.fatsG * 10) / 10}g</span>
              </div>
              {form.status === 'DRAFT' && (
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">هذه الخطة مسودة — لا تظهر للمتدرب. لما تخلص تعديل، اضغط «إظهار الخطة للمتدرب».</p>
              )}
              <div className="flex gap-3">
                {editingId && form.status === 'DRAFT' && (
                  <Button
                    onClick={() => void handleSave('ACTIVE')}
                    disabled={saving}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                  >
                    <Eye className="w-4 h-4 ml-2" />
                    إظهار الخطة للمتدرب
                  </Button>
                )}
                <Button
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                >
                  {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'إنشاء الخطة'}
                </Button>
                <Button onClick={() => setEditorOpen(false)} variant="outline" className="flex-1 rounded-lg">
                  إلغاء
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!dupTarget} onOpenChange={(v) => { if (!v) setDupTarget(null); }}>
        <DialogContent className="rounded-2xl max-w-md w-[95vw]">
          <DialogHeader>
            <DialogTitle>نسخ الخطة لمتدرب آخر</DialogTitle>
            <DialogDescription>
              سيتم إنشاء نسخة كاملة من «{dupTarget?.title}» للمتدرب الذي تختاره، بحالة «مسودة» — لن تظهر له حتى تنشرها من المحرر بعد التعديل.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label className="text-sm font-medium">المتدرب الجديد</Label>
              <select value={dupTraineeId} onChange={(e) => setDupTraineeId(e.target.value)} className={selectCls}>
                <option value="">-- اختر متدرب --</option>
                {trainees.filter((t) => t.id !== dupTarget?.traineeId).map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => void handleDuplicate()} disabled={!dupTraineeId || duplicating} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                {duplicating ? 'جاري النسخ...' : 'نسخ وفتح في المحرر'}
              </Button>
              <Button onClick={() => setDupTarget(null)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف الخطة الغذائية"
        description={`هل أنت متأكد من حذف «${deleteTarget?.title || ''}»؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </CoachLayout>
  );
}
