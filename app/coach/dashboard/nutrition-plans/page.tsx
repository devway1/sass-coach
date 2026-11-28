'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Utensils, Search, Plus, MoreVertical, Calendar, Apple, Trash2 } from 'lucide-react';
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
  DialogTrigger,
} from '@/components/ui/dialog';

type PlanRow = {
  id: string | number;
  title: string;
  client: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  meals: number;
  createdAt: string;
  active: boolean;
};

type TraineeOption = { id: string; name: string };
type MealDraft = { name: string; time: string; calories: string; foodsText: string };

const fallbackPlans: PlanRow[] = [
  {
    id: 1,
    title: 'خطة حرق الدهون',
    client: 'أحمد محمد',
    calories: 1800,
    protein: 150,
    carbs: 180,
    fats: 60,
    meals: 4,
    createdAt: '2026-05-20',
    active: true,
  },
  {
    id: 2,
    title: 'خطة بناء العضلات',
    client: 'سارة خالد',
    calories: 2500,
    protein: 200,
    carbs: 280,
    fats: 70,
    meals: 5,
    createdAt: '2026-05-15',
    active: true,
  },
  {
    id: 3,
    title: 'خطة الحفاظ على الوزن',
    client: 'محمود سالم',
    calories: 2200,
    protein: 180,
    carbs: 220,
    fats: 65,
    meals: 4,
    createdAt: '2026-05-10',
    active: false,
  },
  {
    id: 4,
    title: 'خطة التمثيل الغذائي',
    client: 'ليلى عمر',
    calories: 1600,
    protein: 130,
    carbs: 160,
    fats: 50,
    meals: 3,
    createdAt: '2026-05-05',
    active: true,
  },
];

function mapPlan(p: any): PlanRow {
  return {
    id: p.id,
    title: p.title,
    client: p.trainee?.fullName || '',
    calories: p.totalCalories ?? 0,
    protein: p.proteinG ?? 0,
    carbs: p.carbsG ?? 0,
    fats: p.fatsG ?? 0,
    meals: p.meals?.length ?? 0,
    createdAt: (p.createdAt || '').slice(0, 10),
    active: p.status ? p.status === 'ACTIVE' : true,
  };
}

export default function CoachNutritionPlansPage() {
  const [plans, setPlans] = useState<PlanRow[]>(fallbackPlans);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PlanRow | null>(null);
  const [trainees, setTrainees] = useState<TraineeOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    traineeId: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
  });
  const [mealDrafts, setMealDrafts] = useState<MealDraft[]>([
    { name: 'الإفطار', time: '08:00', calories: '', foodsText: '' },
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/nutrition-plans');
        const items = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled && items.length > 0) {
          setPlans(items.map(mapPlan));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ }
      try {
        const list = await api.get<any>('/coaches/me/trainees');
        const items = Array.isArray(list) ? list : list?.items || [];
        if (!cancelled && items.length > 0) {
          setTrainees(items.map((u: any) => ({ id: u.id, name: u.fullName })));
        }
      } catch { /* trainee select stays empty in demo mode */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filteredPlans = plans.filter(plan =>
    plan.title.includes(searchQuery) || plan.client.includes(searchQuery)
  );

  const updateMeal = (idx: number, patch: Partial<MealDraft>) =>
    setMealDrafts((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));

  const handleAddPlan = async () => {
    if (!formData.title.trim()) { toast.error('أدخل اسم الخطة'); return; }
    if (fromApi && !formData.traineeId) { toast.error('اختر المتدرب'); return; }
    // Meals matching nutritionPlanSchema: name/time/calories + foods[] parsed
    // from a comma/semicolon separated text (quantity 1, unit 'g' defaults).
    const meals = mealDrafts
      .filter((m) => m.name.trim())
      .map((m, i) => ({
        name: m.name.trim(),
        time: m.time.trim() || undefined,
        calories: Number(m.calories) || 0,
        sortOrder: i,
        foods: m.foodsText
          .split(/[;,\n،]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((name) => ({ name, quantity: 1, unit: 'g' })),
      }));
    const payload = {
      title: formData.title.trim(),
      traineeId: formData.traineeId,
      totalCalories: Number(formData.calories) || 0,
      proteinG: Number(formData.protein) || 0,
      carbsG: Number(formData.carbs) || 0,
      fatsG: Number(formData.fats) || 0,
      meals,
    };
    setSaving(true);
    try {
      const created = await api.post<any>('/nutrition-plans', payload);
      setPlans((prev) => [mapPlan(created), ...prev]);
      setFromApi(true);
      toast.success('تم إنشاء الخطة الغذائية');
    } catch (e) {
      if (fromApi) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء الخطة');
        setSaving(false);
        return;
      }
      setPlans((prev) => [{
        id: Date.now(),
        title: payload.title,
        client: trainees.find((t) => t.id === payload.traineeId)?.name || '',
        calories: payload.totalCalories,
        protein: payload.proteinG,
        carbs: payload.carbsG,
        fats: payload.fatsG,
        meals: meals.length,
        createdAt: new Date().toISOString().slice(0, 10),
        active: true,
      }, ...prev]);
      toast.success('تم إنشاء الخطة (وضع تجريبي)');
    }
    setSaving(false);
    setFormData({ title: '', traineeId: '', calories: '', protein: '', carbs: '', fats: '' });
    setMealDrafts([{ name: 'الإفطار', time: '08:00', calories: '', foodsText: '' }]);
    setIsDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (fromApi) {
      try {
        await api.delete(`/nutrition-plans/${deleteTarget.id}`);
        toast.success('تم حذف الخطة');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الخطة');
        setDeleteTarget(null);
        return;
      }
    }
    setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Utensils className="w-6 h-6 text-orange-500" />
              الأنظمة الغذائية
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد الخطط: {plans.length}</p>
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                خطة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إنشاء خطة غذائية جديدة</DialogTitle>
                <DialogDescription>
                  قم بملء البيانات أدناه لإنشاء خطة غذائية جديدة
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="plan-title" className="text-sm font-medium">اسم الخطة</Label>
                  <Input
                    id="plan-title"
                    placeholder="مثال: خطة حرق الدهون"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="plan-trainee" className="text-sm font-medium">المتدرب</Label>
                  <select
                    id="plan-trainee"
                    value={formData.traineeId}
                    onChange={(e) => setFormData({ ...formData, traineeId: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    <option value="">-- اختر متدرب --</option>
                    {trainees.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  {trainees.length === 0 && (
                    <p className="text-xs text-muted-foreground">لا يوجد متدربون مرتبطون بك بعد (أو الخادم غير متصل).</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="plan-calories" className="text-sm font-medium">السعرات اليومية</Label>
                    <Input
                      id="plan-calories"
                      type="number"
                      placeholder="2000"
                      value={formData.calories}
                      onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-protein" className="text-sm font-medium">البروتين (جم)</Label>
                    <Input
                      id="plan-protein"
                      type="number"
                      placeholder="150"
                      value={formData.protein}
                      onChange={(e) => setFormData({ ...formData, protein: e.target.value })}
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-carbs" className="text-sm font-medium">الكربوهيدرات (جم)</Label>
                    <Input
                      id="plan-carbs"
                      type="number"
                      placeholder="200"
                      value={formData.carbs}
                      onChange={(e) => setFormData({ ...formData, carbs: e.target.value })}
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plan-fats" className="text-sm font-medium">الدهون (جم)</Label>
                    <Input
                      id="plan-fats"
                      type="number"
                      placeholder="60"
                      value={formData.fats}
                      onChange={(e) => setFormData({ ...formData, fats: e.target.value })}
                      className="rounded-lg"
                    />
                  </div>
                </div>

                {/* Meals builder */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">الوجبات</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-lg"
                      onClick={() => setMealDrafts((prev) => [...prev, { name: '', time: '', calories: '', foodsText: '' }])}
                    >
                      <Plus className="w-3.5 h-3.5 ml-1" /> إضافة وجبة
                    </Button>
                  </div>
                  {mealDrafts.map((meal, idx) => (
                    <div key={idx} className="border border-border rounded-xl p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="اسم الوجبة (مثال: الإفطار)"
                          value={meal.name}
                          onChange={(e) => updateMeal(idx, { name: e.target.value })}
                          className="rounded-lg"
                        />
                        <Input
                          placeholder="الوقت 08:00"
                          value={meal.time}
                          onChange={(e) => updateMeal(idx, { time: e.target.value })}
                          className="rounded-lg w-28"
                        />
                        <Input
                          type="number"
                          placeholder="سعرات"
                          value={meal.calories}
                          onChange={(e) => updateMeal(idx, { calories: e.target.value })}
                          className="rounded-lg w-28"
                        />
                        {mealDrafts.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="rounded-lg h-9 w-9 p-0 shrink-0"
                            onClick={() => setMealDrafts((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <Input
                        placeholder="الأطعمة مفصولة بفاصلة (اختياري — مثال: بيض مسلوق، شوفان، موز)"
                        value={meal.foodsText}
                        onChange={(e) => updateMeal(idx, { foodsText: e.target.value })}
                        className="rounded-lg"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddPlan}
                    disabled={saving}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                  >
                    {saving ? 'جاري الإنشاء...' : 'إنشاء الخطة'}
                  </Button>
                  <Button
                    onClick={() => setIsDialogOpen(false)}
                    variant="outline"
                    className="flex-1 rounded-lg"
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الخطط</p>
            <p className="text-2xl font-black text-foreground">{plans.length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">خطط نشطة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{plans.filter(p => p.active).length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">متوسط السعرات</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">
              {plans.length ? Math.round(plans.reduce((sum, p) => sum + p.calories, 0) / plans.length) : 0}
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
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
                    <DropdownMenuItem>عرض</DropdownMenuItem>
                    <DropdownMenuItem>تعديل</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>نسخ</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(plan)}>حذف</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Status */}
              <div className="mb-4">
                <Badge className={plan.active ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'}>
                  {plan.active ? 'نشطة' : 'غير نشطة'}
                </Badge>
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
              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm">
                عرض التفاصيل
              </Button>
            </div>
          ))}
        </div>
      </div>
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
