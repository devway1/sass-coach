'use client';

import { useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn, calculateFullMacros, getActivityLabel, getBMICategory, calculateBMI } from '@/lib/utils';
import {
  Calculator,
  Flame,
  Dumbbell,
  TrendingDown,
  Target,
  Info,
  ArrowLeft,
  ChartBar,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { CalorieCalculation } from '@/types';

const activityOptions = [
  { value: 'sedentary', label: 'مستقر', desc: 'عمل مكتبي، لا رياضة', multiplier: '×1.2' },
  { value: 'light', label: 'خفيف', desc: '1-3 أيام/أسبوع', multiplier: '×1.375' },
  { value: 'moderate', label: 'متوسط', desc: '3-5 أيام/أسبوع', multiplier: '×1.55' },
  { value: 'active', label: 'نشيط', desc: '6-7 أيام/أسبوع', multiplier: '×1.725' },
  { value: 'very_active', label: 'نشيط جداً', desc: 'تمارين مكثفة يومية', multiplier: '×1.9' },
];

function MacroBar({ value, max, color, label, unit = 'ج' }: {
  value: number;
  max: number;
  color: string;
  label: string;
  unit?: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className={cn('font-bold text-sm', color)}>
          {value}
          {unit}
        </span>
      </div>
      <div className="h-2.5 bg-secondary rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-1000', color.replace('text-', 'bg-'))}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ResultCard({
  icon: Icon,
  title,
  value,
  unit,
  description,
  color,
  bg,
  isMain = false,
}: {
  icon: React.ElementType;
  title: string;
  value: number;
  unit: string;
  description: string;
  color: string;
  bg: string;
  isMain?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl p-5 border text-center transition-all duration-300 hover:shadow-lg',
        bg,
        isMain ? 'ring-2 ring-orange-500 shadow-lg shadow-orange-500/20' : 'border-border'
      )}
    >
      {isMain && (
        <Badge className="bg-orange-500 text-white text-xs font-bold mb-3 shadow-none">
          الأهم
        </Badge>
      )}
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3', bg)}>
        <Icon className={cn('w-5 h-5', color)} />
      </div>
      <div className={cn('text-3xl font-black mb-1', color)}>{value.toLocaleString('ar-SA-u-nu-latn')}</div>
      <div className="text-xs text-muted-foreground mb-1">{unit}</div>
      <div className="font-semibold text-foreground text-sm">{title}</div>
      <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</div>
    </div>
  );
}

export default function CalculatorPage() {
  const [form, setForm] = useState({
    age: '',
    weight: '',
    height: '',
    gender: 'male',
    activityLevel: 'moderate',
  });
  const [result, setResult] = useState<CalorieCalculation | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setResult(null);
  };

  const calculate = async () => {
    if (!form.age || !form.weight || !form.height) return;
    setIsCalculating(true);
    await new Promise((r) => setTimeout(r, 600));
    const res = calculateFullMacros(
      parseFloat(form.weight),
      parseFloat(form.height),
      parseInt(form.age),
      form.gender as 'male' | 'female',
      form.activityLevel
    );
    setResult(res);
    setIsCalculating(false);
  };

  const bmi = form.weight && form.height
    ? calculateBMI(parseFloat(form.weight), parseFloat(form.height))
    : null;
  const bmiCategory = bmi ? getBMICategory(bmi) : null;

  const isFormValid = form.age && form.weight && form.height;

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        {/* Header */}
        <section className="gradient-hero pt-36 pb-16">
          <div className="container-custom text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-orange-500/20 border border-orange-500/30 rounded-2xl mb-4">
              <Calculator className="w-7 h-7 text-orange-400" />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
              حاسبة السعرات الحرارية
            </h1>
            <p className="text-gray-300 max-w-xl mx-auto text-base">
              احسب احتياجك اليومي من السعرات والماكرو بدقة علمية لتحقيق هدفك
            </p>
          </div>
        </section>

        <div className="container-custom py-12">
          <div className="grid lg:grid-cols-5 gap-8 max-w-5xl mx-auto">
            {/* Input Form */}
            <div className="lg:col-span-2">
              <div className="bg-card border border-border rounded-3xl p-6 shadow-sm sticky top-24 space-y-6">
                <h2 className="font-black text-foreground text-lg">أدخل بياناتك</h2>

                {/* Gender */}
                <div className="space-y-3">
                  <Label className="font-semibold text-sm">الجنس</Label>
                  <RadioGroup
                    value={form.gender}
                    onValueChange={(v) => update('gender', v)}
                    className="grid grid-cols-2 gap-2"
                  >
                    {[
                      { value: 'male', label: 'ذكر', emoji: '👨' },
                      { value: 'female', label: 'أنثى', emoji: '👩' },
                    ].map((opt) => (
                      <div key={opt.value}>
                        <RadioGroupItem value={opt.value} id={`gender-${opt.value}`} aria-label={opt.label} className="sr-only" />
                        <Label
                          htmlFor={`gender-${opt.value}`}
                          className={cn(
                            'flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all font-semibold text-sm',
                            form.gender === opt.value
                              ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400'
                              : 'border-border hover:border-orange-300'
                          )}
                        >
                          {opt.emoji} {opt.label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                {/* Age */}
                <div className="space-y-2">
                  <Label htmlFor="calc-age" className="font-semibold text-sm">العمر (سنة)</Label>
                  <Input
                    id="calc-age"
                    type="number"
                    placeholder="25"
                    min="10"
                    max="80"
                    value={form.age}
                    onChange={(e) => update('age', e.target.value)}
                    className="h-11 text-center font-bold text-lg"
                  />
                </div>

                {/* Weight */}
                <div className="space-y-2">
                  <Label htmlFor="calc-weight" className="font-semibold text-sm">الوزن (كجم)</Label>
                  <Input
                    id="calc-weight"
                    type="number"
                    placeholder="75"
                    min="30"
                    max="300"
                    value={form.weight}
                    onChange={(e) => update('weight', e.target.value)}
                    className="h-11 text-center font-bold text-lg"
                  />
                </div>

                {/* Height */}
                <div className="space-y-2">
                  <Label htmlFor="calc-height" className="font-semibold text-sm">الطول (سم)</Label>
                  <Input
                    id="calc-height"
                    type="number"
                    placeholder="175"
                    min="100"
                    max="250"
                    value={form.height}
                    onChange={(e) => update('height', e.target.value)}
                    className="h-11 text-center font-bold text-lg"
                  />
                </div>

                {/* BMI Preview */}
                {bmi && (
                  <div className="bg-secondary/50 rounded-xl p-3 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">مؤشر كتلة الجسم</span>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-foreground">{bmi}</span>
                      <span className={cn('text-xs font-semibold', bmiCategory?.color)}>
                        {bmiCategory?.category}
                      </span>
                    </div>
                  </div>
                )}

                {/* Activity Level */}
                <div className="space-y-3">
                  <Label className="font-semibold text-sm">مستوى النشاط</Label>
                  <div className="space-y-2">
                    {activityOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update('activityLevel', opt.value)}
                        className={cn(
                          'w-full flex items-center justify-between p-2.5 rounded-xl border transition-all text-right',
                          form.activityLevel === opt.value
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10'
                            : 'border-border hover:border-orange-300'
                        )}
                      >
                        <div>
                          <div className={cn(
                            'font-semibold text-sm',
                            form.activityLevel === opt.value ? 'text-orange-600 dark:text-orange-400' : 'text-foreground'
                          )}>
                            {opt.label}
                          </div>
                          <div className="text-xs text-muted-foreground">{opt.desc}</div>
                        </div>
                        <span className={cn(
                          'text-xs font-bold',
                          form.activityLevel === opt.value ? 'text-orange-500' : 'text-muted-foreground'
                        )}>
                          {opt.multiplier}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={calculate}
                  disabled={!isFormValid || isCalculating}
                  className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25"
                >
                  {isCalculating ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      جاري الحساب...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Calculator className="w-4 h-4" />
                      احسب الآن
                    </div>
                  )}
                </Button>
              </div>
            </div>

            {/* Results */}
            <div className="lg:col-span-3 space-y-6">
              {!result ? (
                <div className="flex flex-col items-center justify-center h-[400px] text-center">
                  <div className="w-20 h-20 bg-orange-50 dark:bg-orange-500/10 rounded-3xl flex items-center justify-center mb-4">
                    <ChartBar className="w-10 h-10 text-orange-400" />
                  </div>
                  <h3 className="font-bold text-foreground text-lg mb-2">أدخل بياناتك واضغط احسب</h3>
                  <p className="text-muted-foreground text-sm max-w-xs">
                    ستحصل على تحليل دقيق لاحتياجك من السعرات والماكرو لكل هدف
                  </p>
                </div>
              ) : (
                <>
                  {/* Main Calorie Results */}
                  <div>
                    <h3 className="font-black text-foreground text-lg mb-4 flex items-center gap-2">
                      <Flame className="w-5 h-5 text-orange-500" />
                      نتائج السعرات الحرارية
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <ResultCard
                        icon={TrendingDown}
                        title="للتنشيف (حرق الدهون)"
                        value={result.cutting_calories}
                        unit="سعرة/يوم"
                        description="عجز 500 سعرة لخسارة 0.5 كجم/أسبوع"
                        color="text-blue-500"
                        bg="bg-blue-50 dark:bg-blue-500/10"
                      />
                      <ResultCard
                        icon={Target}
                        title="للمحافظة على الوزن"
                        value={result.maintenance_calories}
                        unit="سعرة/يوم"
                        description="TDEE - سعراتك اليومية"
                        color="text-orange-500"
                        bg="bg-orange-50 dark:bg-orange-500/10"
                        isMain
                      />
                      <ResultCard
                        icon={Dumbbell}
                        title="للتضخيم (بناء العضل)"
                        value={result.bulking_calories}
                        unit="سعرة/يوم"
                        description="فائض 300 سعرة لبناء العضل"
                        color="text-green-600 dark:text-green-400"
                        bg="bg-green-50 dark:bg-green-500/10"
                      />
                    </div>
                  </div>

                  {/* BMR & TDEE */}
                  <div className="bg-card border border-border rounded-2xl p-6 grid grid-cols-2 gap-4">
                    <TooltipProvider>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <span className="text-sm font-semibold text-muted-foreground">BMR</span>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="w-3.5 h-3.5 text-muted-foreground/60" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs">معدل الأيض الأساسي - السعرات التي يحرقها جسمك في الراحة</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="text-2xl font-black text-foreground">{result.bmr.toLocaleString('ar-SA-u-nu-latn')}</div>
                        <div className="text-xs text-muted-foreground">سعرة/يوم</div>
                      </div>
                      <div className="text-center border-r border-border">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <span className="text-sm font-semibold text-muted-foreground">TDEE</span>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="w-3.5 h-3.5 text-muted-foreground/60" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs">إجمالي السعرات اليومية = BMR × مستوى النشاط</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="text-2xl font-black text-foreground">{result.tdee.toLocaleString('ar-SA-u-nu-latn')}</div>
                        <div className="text-xs text-muted-foreground">سعرة/يوم</div>
                      </div>
                    </TooltipProvider>
                  </div>

                  {/* Macros */}
                  <div className="bg-card border border-border rounded-2xl p-6">
                    <h3 className="font-black text-foreground text-base mb-5 flex items-center gap-2">
                      <ChartBar className="w-5 h-5 text-orange-500" />
                      توزيع الماكرو (للمحافظة)
                    </h3>
                    <div className="space-y-4">
                      <MacroBar
                        label="البروتين"
                        value={result.protein_g}
                        max={result.protein_g + result.carbs_g + result.fats_g}
                        color="text-orange-500"
                        unit="ج"
                      />
                      <MacroBar
                        label="الكربوهيدرات"
                        value={result.carbs_g}
                        max={result.protein_g + result.carbs_g + result.fats_g}
                        color="text-blue-500"
                      />
                      <MacroBar
                        label="الدهون"
                        value={result.fats_g}
                        max={result.protein_g + result.carbs_g + result.fats_g}
                        color="text-yellow-500"
                      />
                    </div>

                    {/* Macro Summary */}
                    <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-border">
                      {[
                        { label: 'بروتين', value: result.protein_g, cal: result.protein_g * 4, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
                        { label: 'كارب', value: result.carbs_g, cal: result.carbs_g * 4, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
                        { label: 'دهون', value: result.fats_g, cal: result.fats_g * 9, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-500/10' },
                      ].map((macro) => (
                        <div key={macro.label} className={cn('rounded-xl p-3 text-center', macro.bg)}>
                          <div className={cn('text-xl font-black', macro.color)}>{macro.value}ج</div>
                          <div className="text-xs text-muted-foreground font-medium">{macro.label}</div>
                          <div className="text-xs text-muted-foreground">{macro.cal} سعرة</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-center text-white">
                    <h3 className="font-black text-xl mb-2">تريد خطة مخصصة بالكامل؟</h3>
                    <p className="text-orange-100 text-sm mb-4">
                      الأرقام هنا تقديرية. احصل على نظام غذائي مخصص دقيق مع متابعة أسبوعية
                    </p>
                    <a
                      href="/register"
                      className="inline-flex items-center gap-2 bg-white text-orange-600 dark:text-orange-400 font-bold px-6 py-3 rounded-xl hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-colors shadow-lg"
                    >
                      ابدأ مع مدرب متخصص
                      <ArrowLeft className="w-4 h-4" />
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
