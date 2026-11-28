'use client';

import { useEffect, useState } from 'react';
import { api, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Utensils,
  Plus,
  Edit2,
  Trash2,
  ChefHat,
  Apple,
  Flame,
  Clock,
  AlertCircle,
  CheckCircle2,
  TrendingDown,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';

const currentPlan = {
  title: 'نظام حرق الدهون المتقدم',
  calories: 2000,
  protein: 180,
  carbs: 200,
  fats: 67,
  startDate: '2026-05-01',
  isActive: true,
};

const meals = [
  {
    id: 1,
    name: 'الإفطار',
    time: '08:00',
    calories: 450,
    protein: 40,
    carbs: 45,
    fats: 15,
    foods: [
      { name: 'بيض', quantity: 3, unit: 'حبة', calories: 210, protein: 18 },
      { name: 'خبز أسمر', quantity: 2, unit: 'شريحة', calories: 160, protein: 6 },
      { name: 'زبدة فول سوداني', quantity: 1, unit: 'ملعقة', calories: 95, protein: 4 },
    ],
    alternatives: [
      { name: 'شوفان', quantity: 50, unit: 'جرام' },
      { name: 'دجاج مشوي', quantity: 150, unit: 'جرام' },
    ],
  },
  {
    id: 2,
    name: 'وجبة متوسطة',
    time: '11:00',
    calories: 200,
    protein: 25,
    carbs: 20,
    fats: 5,
    foods: [
      { name: 'تفاح', quantity: 1, unit: 'حبة', calories: 95, protein: 0 },
      { name: 'مكسرات مشكلة', quantity: 30, unit: 'جرام', calories: 180, protein: 6 },
    ],
  },
  {
    id: 3,
    name: 'الغداء',
    time: '14:00',
    calories: 650,
    protein: 55,
    carbs: 70,
    fats: 20,
    foods: [
      { name: 'أرز أبيض', quantity: 150, unit: 'جرام', calories: 195, protein: 4 },
      { name: 'صدر دجاج مشوي', quantity: 250, unit: 'جرام', calories: 330, protein: 65 },
      { name: 'سلطة خضار', quantity: 200, unit: 'جرام', calories: 40, protein: 3 },
      { name: 'زيت زيتون', quantity: 1, unit: 'ملعقة', calories: 120, protein: 0 },
    ],
  },
  {
    id: 4,
    name: 'وجبة ما بعد التمرين',
    time: '18:00',
    calories: 300,
    protein: 40,
    carbs: 45,
    fats: 2,
    foods: [
      { name: 'بروتين مسحوق', quantity: 30, unit: 'جرام', calories: 120, protein: 25 },
      { name: 'موز', quantity: 1, unit: 'حبة', calories: 105, protein: 1 },
      { name: 'أرز نيء', quantity: 50, unit: 'جرام', calories: 130, protein: 2 },
    ],
  },
  {
    id: 5,
    name: 'العشاء',
    time: '21:00',
    calories: 400,
    protein: 45,
    carbs: 40,
    fats: 12,
    foods: [
      { name: 'سمك السلمون', quantity: 200, unit: 'جرام', calories: 280, protein: 35 },
      { name: 'بطاطا حلوة', quantity: 150, unit: 'جرام', calories: 125, protein: 2 },
      { name: 'بروكلي مسلوق', quantity: 200, unit: 'جرام', calories: 60, protein: 5 },
    ],
  },
];

const mealLogs = [
  {
    date: '2026-06-03',
    meals: [
      { name: 'الإفطار', status: 'completed', time: '08:15' },
      { name: 'وجبة متوسطة', status: 'completed', time: '10:45' },
      { name: 'الغداء', status: 'completed', time: '14:00' },
      { name: 'وجبة ما بعد التمرين', status: 'pending', time: null },
      { name: 'العشاء', status: 'pending', time: null },
    ],
    totalCalories: 1300,
    targetCalories: 2000,
    adherence: 65,
  },
];

function MealCard({ meal, onEdit, onDelete }: any) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-orange-500" />
            <span className="font-bold text-foreground">{meal.name}</span>
            <span className="text-xs text-muted-foreground">{meal.time}</span>
          </div>
          <p className="text-xs text-muted-foreground">{meal.foods.length} مكونات</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 rounded-lg"
            onClick={() => onEdit(meal)}
          >
            <Edit2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onDelete(meal.id)}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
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
        {meal.foods.map((food: any, i: number) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Apple className="w-3 h-3 text-orange-500" />
              <span>{food.name}</span>
            </div>
            <span className="font-semibold text-foreground">
              {food.quantity} {food.unit}
            </span>
          </div>
        ))}
      </div>

      {meal.alternatives && meal.alternatives.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground mb-2">🔄 بدائل</p>
          <div className="space-y-1">
            {meal.alternatives.map((alt: any, i: number) => (
              <div key={i} className="text-xs text-muted-foreground">
                • {alt.name} ({alt.quantity} {alt.unit})
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

type MealRow = {
  id: string | number;
  name: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  foods: { name: string; quantity: number; unit: string; calories: number; protein: number }[];
  alternatives?: { name: string; quantity: number; unit: string }[];
};

const fallbackMeals: MealRow[] = meals.map((m: any) => ({ ...m }));

export default function NutritionPage() {
  const [activeTab, setActiveTab] = useState('current-plan');
  const [plan, setPlan] = useState(currentPlan);
  const [mealRows, setMealRows] = useState<MealRow[]>(fallbackMeals);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); return; }
      try {
        const data = await api.get<any[]>('/nutrition-plans');
        const plans = Array.isArray(data) ? data : [];
        const active = plans.find((p: any) => p.status === 'ACTIVE' || p.isActive) || plans[0];
        if (!cancelled && active) {
          setPlan({
            title: active.title || currentPlan.title,
            calories: active.totalCalories ?? 0,
            protein: active.proteinG ?? 0,
            carbs: active.carbsG ?? 0,
            fats: active.fatsG ?? 0,
            startDate: active.startDate ? String(active.startDate).slice(0, 10) : '',
            isActive: active.status ? active.status === 'ACTIVE' : true,
          });
          if (Array.isArray(active.meals)) {
            setMealRows(active.meals.map((m: any) => ({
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
                unit: f.unit || 'جرام',
                calories: f.calories ?? 0,
                protein: f.proteinG ?? 0,
              })),
            })));
          }
          setFromApi(true);
        }
      } catch { /* not logged in / API down — demo data stays, labelled */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const proteinCal = Math.round(plan.protein * 4);
  const carbsCal = Math.round(plan.carbs * 4);
  const fatsCal = Math.round(plan.fats * 9);
  const totalCal = plan.calories || 1;
  const pct = (v: number) => Math.min(100, Math.round((v / totalCal) * 100));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Utensils className="w-6 h-6 text-orange-500" />
              النظام الغذائي
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">خطتك الغذائية الحالية والوجبات</p>
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
          <Button
            onClick={() => toast.info('لطلب تعديل على خطتك الغذائية، راسل مدربك من صفحة الرسائل')}
            className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-6 h-11 shadow-lg shadow-orange-500/25"
          >
            <Plus className="w-4 h-4 ml-2" />
            طلب تعديل
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 rounded-xl h-11 p-1 bg-secondary">
            <TabsTrigger value="current-plan" className="rounded-lg font-semibold">
              الخطة الحالية
            </TabsTrigger>
            <TabsTrigger value="meals" className="rounded-lg font-semibold">
              الوجبات
            </TabsTrigger>
            <TabsTrigger value="logs" className="rounded-lg font-semibold">
              السجل
            </TabsTrigger>
          </TabsList>

          {/* Current Plan Tab */}
          <TabsContent value="current-plan" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-foreground">{plan.title}</h2>
                  <p className="text-muted-foreground text-sm mt-1">{plan.startDate ? `نشط منذ ${plan.startDate}` : 'نشط منذ 1 يونيو 2026'}</p>
                </div>
                <Badge className="bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 font-semibold">
                  🟢 نشط
                </Badge>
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

              {/* Nutrition Info */}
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

            {/* Notes */}
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-6">
              <h3 className="font-bold text-blue-700 dark:text-blue-400 mb-3">📋 ملاحظات المدرب</h3>
              <p className="text-blue-600 dark:text-blue-300 text-sm leading-relaxed">
                الخطة الحالية مصممة لحرق الدهون بسرعة مع الحفاظ على العضلات. يرجى الالتزام بالسعرات والماكرو بدقة. يمكنك التبديل بين البدائل المقترحة في كل وجبة حسب توفرها.
              </p>
            </div>
          </TabsContent>

          {/* Meals Tab */}
          <TabsContent value="meals" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 gap-4">
              {mealRows.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  onEdit={() => toast.info('تعديل الوجبات يتم بواسطة مدربك — راسله من صفحة الرسائل')}
                  onDelete={() => toast.info('حذف الوجبات يتم بواسطة مدربك — راسله من صفحة الرسائل')}
                />
              ))}
              {fromApi && mealRows.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">لا توجد وجبات في خطتك بعد — سيضيفها مدربك قريباً</p>
              )}
            </div>
          </TabsContent>

          {/* Logs Tab */}
          <TabsContent value="logs" className="space-y-6 mt-6">
            {mealLogs.map((log, i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-foreground">{log.date}</h3>
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">الالتزام</div>
                      <div className={cn('text-lg font-black', log.adherence >= 80 ? 'text-green-500' : 'text-orange-500')}>
                        {log.adherence}%
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {log.meals.map((meal: any, j: number) => (
                    <div key={j} className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
                      <div className="flex items-center gap-3">
                        {meal.status === 'completed' ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />
                        )}
                        <span className="font-medium text-foreground text-sm">{meal.name}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{meal.time || '--:--'}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">إجمالي السعرات</span>
                    <div className="text-right">
                      <div className="font-bold text-foreground">
                        {log.totalCalories} / {log.targetCalories}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        متبقي: {log.targetCalories - log.totalCalories}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-orange-500 to-orange-400 rounded-full transition-all"
                      style={{ width: `${(log.totalCalories / log.targetCalories) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
