'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { ListSkeleton } from '@/components/dashboard/skeletons';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { ExportPdfButton, NutritionPlanPrintView, PlanPdfViewer, PlanPrintStyles, PrintPortal } from '@/components/dashboard/plan-pdf';
import { PlanChangeRequestButton } from '@/components/dashboard/plan-change-request';
import {
  Utensils,
  Plus,
  Apple,
  Flame,
  Clock,
  AlertCircle,
} from 'lucide-react';

type FoodRow = {
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
};

type MealRow = {
  id: string;
  name: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  foods: FoodRow[];
};

type PlanRow = {
  id: string;
  title: string;
  description: string;
  status: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  startDate: string;
  endDate: string;
  pdfUrl: string;
  meals: MealRow[];
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'نشطة',
  DRAFT: 'مسودة',
  ARCHIVED: 'مؤرشفة',
};

function MealCard({ meal }: { meal: MealRow }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-orange-500" />
            <span className="font-bold text-foreground">{meal.name}</span>
            {meal.time && <span className="text-xs text-muted-foreground">{meal.time}</span>}
          </div>
          <p className="text-xs text-muted-foreground">{meal.foods.length} مكونات</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 p-3 bg-secondary/30 rounded-xl mb-4">
        <div className="text-center">
          <div className="text-xs text-muted-foreground mb-1">السعرات</div>
          <div className="font-bold text-foreground text-sm">{meal.calories}</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-muted-foreground mb-1">بروتين</div>
          <div className="font-bold text-orange-500 text-sm">{meal.protein}ج</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-muted-foreground mb-1">كارب</div>
          <div className="font-bold text-blue-500 text-sm">{meal.carbs}ج</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-muted-foreground mb-1">دهون</div>
          <div className="font-bold text-yellow-500 text-sm">{meal.fats}ج</div>
        </div>
      </div>

      <div className="space-y-2">
        {meal.foods.map((food, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Apple className="w-3 h-3 text-orange-500" />
              <span>{food.name}</span>
            </div>
            <span className="font-semibold text-foreground">
              {food.quantity} {food.unit}
              {food.calories ? <span className="text-muted-foreground font-normal"> • {food.calories} سعرة</span> : null}
            </span>
          </div>
        ))}
        {meal.foods.length === 0 && (
          <p className="text-xs text-muted-foreground">لا توجد مكونات مسجلة لهذه الوجبة بعد</p>
        )}
      </div>
    </div>
  );
}

export default function NutritionPage() {
  const [activeTab, setActiveTab] = useState('current-plan');
  const [plan, setPlan] = useState<PlanRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Fixes round item 3: coach-directed actions («طلب تعديل») are only offered
  // to trainees with an ACTIVE subscription AND an existing plan.
  const [hasActiveSub, setHasActiveSub] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/subscriptions');
        const list = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled) setHasActiveSub(list.some((s: any) => s.status === 'ACTIVE'));
      } catch { /* stays false — the action stays hidden */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    if (!tokenStore.access) { setLoading(false); setLoadError(true); return; }
    try {
      const data = await api.get<any[]>('/nutrition-plans');
      const plans = Array.isArray(data) ? data : [];
      const active = plans.find((p: any) => p.status === 'ACTIVE') || plans[0];
      if (active) {
        setPlan({
          id: active.id,
          title: active.title || '',
          description: active.description || '',
          status: active.status || '',
          calories: active.totalCalories ?? 0,
          protein: active.proteinG ?? 0,
          carbs: active.carbsG ?? 0,
          fats: active.fatsG ?? 0,
          startDate: active.startDate ? String(active.startDate).slice(0, 10) : '',
          endDate: active.endDate ? String(active.endDate).slice(0, 10) : '',
          pdfUrl: active.pdfUrl || '',
          meals: Array.isArray(active.meals)
            ? active.meals.map((m: any) => ({
                id: m.id,
                name: m.name || 'وجبة',
                time: m.time || '',
                calories: m.calories ?? 0,
                protein: m.proteinG ?? 0,
                carbs: m.carbsG ?? 0,
                fats: m.fatsG ?? 0,
                foods: (m.foods || []).map((f: any) => ({
                  name: f.name,
                  quantity: f.quantity ?? 1,
                  unit: f.unit || 'g',
                  calories: f.calories ?? 0,
                  protein: f.proteinG ?? 0,
                })),
              }))
            : [],
        });
      } else {
        setPlan(null);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => { if (!cancelled) await load(); })();
    return () => { cancelled = true; };
  }, [load, reloadKey]);

  const proteinCal = plan ? Math.round(plan.protein * 4) : 0;
  const carbsCal = plan ? Math.round(plan.carbs * 4) : 0;
  const fatsCal = plan ? Math.round(plan.fats * 9) : 0;
  const macroTotal = proteinCal + carbsCal + fatsCal;
  const pctBase = plan && plan.calories > 0 ? plan.calories : macroTotal;
  const pct = (v: number) => (pctBase > 0 ? Math.min(100, Math.round((v / pctBase) * 100)) : 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Utensils className="w-6 h-6 text-orange-500" />
              النظام الغذائي
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">خطتك الغذائية الحالية والوجبات</p>
          </div>
          <div className="flex items-center gap-2">
            {plan && <ExportPdfButton className="rounded-xl h-11 print:hidden" />}
            {plan && hasActiveSub && (
              <PlanChangeRequestButton
                planType="NUTRITION"
                planId={plan.id}
                className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-6 h-11 shadow-lg shadow-orange-500/25"
              />
            )}
          </div>
        </div>
        <PlanPrintStyles />
        {plan && (
          <PrintPortal>
            <NutritionPlanPrintView plan={plan} />
          </PrintPortal>
        )}

        {loading && !plan ? (
          <ListSkeleton rows={4} />
        ) : loadError ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
            <p className="font-bold text-foreground">تعذر تحميل خطتك الغذائية من الخادم</p>
            <p className="text-sm text-muted-foreground">تحقق من اتصالك ثم حاول مرة أخرى</p>
            <Button onClick={() => setReloadKey((k) => k + 1)} variant="outline" className="rounded-xl">
              إعادة المحاولة
            </Button>
          </div>
        ) : !loading && !plan ? (
          <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center">
            <p className="font-bold text-foreground mb-1">لا توجد خطة غذائية بعد</p>
            <p className="text-sm text-muted-foreground">لم يضف مدربك خطة غذائية لحسابك حتى الآن — ستظهر هنا فور إضافتها.</p>
          </div>
        ) : plan ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-xl h-11 p-1 bg-secondary">
              <TabsTrigger value="current-plan" className="rounded-lg font-semibold">
                الخطة الحالية
              </TabsTrigger>
              <TabsTrigger value="meals" className="rounded-lg font-semibold">
                الوجبات
              </TabsTrigger>
            </TabsList>

            {/* Current Plan Tab */}
            <TabsContent value="current-plan" className="space-y-6 mt-6">
              {plan.pdfUrl && <PlanPdfViewer pdfUrl={plan.pdfUrl} title="نسخة PDF من خطتك الغذائية" />}
              <div className="bg-card border border-border rounded-2xl p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-black text-foreground">{plan.title}</h2>
                    {plan.startDate && (
                      <p className="text-muted-foreground text-sm mt-1">
                        بدأت في {plan.startDate}{plan.endDate ? ` — تنتهي في ${plan.endDate}` : ''}
                      </p>
                    )}
                  </div>
                  {plan.status && (
                    <Badge className={cn(
                      'font-semibold',
                      plan.status === 'ACTIVE'
                        ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                        : 'bg-secondary text-muted-foreground'
                    )}>
                      {STATUS_LABELS[plan.status] || plan.status}
                    </Badge>
                  )}
                </div>

                {/* Daily Macros Summary */}
                <div className="bg-secondary/50 rounded-xl p-5 mb-6">
                  <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-orange-500" />
                    إجمالي السعرات والماكرو اليومي
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'السعرات', value: plan.calories, unit: 'سعرة', color: 'text-orange-500' },
                      { label: 'البروتين', value: plan.protein, unit: 'جرام', color: 'text-orange-500' },
                      { label: 'الكربوهيدرات', value: plan.carbs, unit: 'جرام', color: 'text-blue-500' },
                      { label: 'الدهون', value: plan.fats, unit: 'جرام', color: 'text-yellow-500' },
                    ].map((item, i) => (
                      <div key={i} className="bg-card rounded-xl p-4 text-center border border-border">
                        <div className="text-xs text-muted-foreground mb-2">{item.label}</div>
                        <div className={cn('text-2xl font-black', item.color)}>{item.value}</div>
                        <div className="text-xs text-muted-foreground mt-1">{item.unit}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Macro split — derived arithmetically from the plan's own values */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl">
                    <span className="text-sm text-blue-700 dark:text-blue-400 font-medium">بروتين ({pct(proteinCal)}%)</span>
                    <div className="w-40 h-2 bg-blue-200 dark:bg-blue-500/20 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct(proteinCal)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{proteinCal} سعرة</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-xl">
                    <span className="text-sm text-orange-700 dark:text-orange-400 font-medium">كربوهيدرات ({pct(carbsCal)}%)</span>
                    <div className="w-40 h-2 bg-orange-200 dark:bg-orange-500/20 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500 rounded-full" style={{ width: `${pct(carbsCal)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-orange-600 dark:text-orange-400">{carbsCal} سعرة</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 rounded-xl">
                    <span className="text-sm text-yellow-700 dark:text-yellow-400 font-medium">دهون ({pct(fatsCal)}%)</span>
                    <div className="w-40 h-2 bg-yellow-200 dark:bg-yellow-500/20 rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${pct(fatsCal)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-yellow-600 dark:text-yellow-400">{fatsCal} سعرة</span>
                  </div>
                </div>
              </div>

              {/* Plan description from the API (written by the coach) */}
              {plan.description && (
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-6">
                  <h3 className="font-bold text-blue-700 dark:text-blue-400 mb-3">📋 وصف الخطة من مدربك</h3>
                  <p className="text-blue-600 dark:text-blue-300 text-sm leading-relaxed">{plan.description}</p>
                </div>
              )}
            </TabsContent>

            {/* Meals Tab */}
            <TabsContent value="meals" className="space-y-6 mt-6">
              <div className="grid grid-cols-1 gap-4">
                {plan.meals.map((meal) => (
                  <MealCard key={meal.id} meal={meal} />
                ))}
                {plan.meals.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">لا توجد وجبات في خطتك بعد — سيضيفها مدربك قريباً</p>
                )}
              </div>
            </TabsContent>
          </Tabs>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
