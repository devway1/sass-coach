import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CalorieCalculation } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'م';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'ك';
  return num.toString();
}

/** Platform currency display label (Egyptian Pound). The platform switched
 * currency platform-wide from SAR to EGP — amounts were NOT converted, only
 * the unit. Legacy 'SAR' codes stored on historical packages/payments (and
 * the old Arabic label) therefore render as ج.م like everything else. */
export function currencyLabel(code?: string | null): string {
  return !code || code === 'SAR' || code === 'EGP' || code === 'ر.س' ? 'ج.م' : code;
}

export function formatCurrency(amount: number, currency = 'EGP'): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const target = new Date(date);
  const diff = now.getTime() - target.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  if (days < 7) return `منذ ${days} يوم`;
  return formatDate(date);
}

export function calculateBMR(
  weight: number,
  height: number,
  age: number,
  gender: 'male' | 'female'
): number {
  if (gender === 'male') {
    return 10 * weight + 6.25 * height - 5 * age + 5;
  }
  return 10 * weight + 6.25 * height - 5 * age - 161;
}

export function calculateTDEE(bmr: number, activityLevel: string): number {
  const multipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };
  return bmr * (multipliers[activityLevel] || 1.2);
}

export function calculateNutrition(calories: number): {
  protein_g: number;
  carbs_g: number;
  fats_g: number;
} {
  const protein_g = Math.round((calories * 0.3) / 4);
  const fats_g = Math.round((calories * 0.25) / 9);
  const carbs_g = Math.round((calories * 0.45) / 4);
  return { protein_g, carbs_g, fats_g };
}

export function calculateFullMacros(
  weight: number,
  height: number,
  age: number,
  gender: 'male' | 'female',
  activityLevel: string
): CalorieCalculation {
  const bmr = calculateBMR(weight, height, age, gender);
  const tdee = calculateTDEE(bmr, activityLevel);
  const maintenance_calories = Math.round(tdee);
  const cutting_calories = Math.round(tdee - 500);
  const bulking_calories = Math.round(tdee + 300);
  const nutrition = calculateNutrition(maintenance_calories);

  return {
    age,
    weight,
    height,
    gender,
    activity_level: activityLevel,
    bmr: Math.round(bmr),
    tdee: maintenance_calories,
    cutting_calories,
    bulking_calories,
    maintenance_calories,
    ...nutrition,
  };
}

export function getProgressPercentage(current: number, target: number, start: number): number {
  if (start === target) return 100;
  const totalChange = Math.abs(target - start);
  const achievedChange = Math.abs(current - start);
  return Math.min(100, Math.round((achievedChange / totalChange) * 100));
}

export function getBMICategory(bmi: number): {
  category: string;
  color: string;
} {
  if (bmi < 18.5) return { category: 'نقص الوزن', color: 'text-blue-500' };
  if (bmi < 25) return { category: 'وزن طبيعي', color: 'text-green-500' };
  if (bmi < 30) return { category: 'زيادة الوزن', color: 'text-yellow-500' };
  return { category: 'سمنة', color: 'text-red-500' };
}

export function calculateBMI(weight: number, height: number): number {
  const heightInMeters = height / 100;
  return parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(1));
}

export function getGoalLabel(goal: string): string {
  const goals: Record<string, string> = {
    muscle_gain: 'زيادة العضلات',
    fat_loss: 'حرق الدهون',
    body_recomposition: 'إعادة تشكيل الجسم',
    fitness: 'تحسين اللياقة',
    competition: 'التحضير للبطولات',
  };
  return goals[goal] || goal;
}

export function getActivityLabel(activity: string): string {
  const activities: Record<string, string> = {
    sedentary: 'مستقر (لا تمارس رياضة)',
    light: 'خفيف (1-3 أيام/أسبوع)',
    moderate: 'متوسط (3-5 أيام/أسبوع)',
    active: 'نشيط (6-7 أيام/أسبوع)',
    very_active: 'نشيط جداً (تمارين مكثفة)',
  };
  return activities[activity] || activity;
}

/** «2026-06» -> «يونيو 2026» (Western digits, Arabic month). Values that are
 * already display labels (e.g. the admin endpoint returns «يونيو») pass through. */
export function formatMonthLabel(month: string): string {
  const v = (month || '').trim();
  if (!v) return '—';
  if (!/^\d{4}-\d{2}$/.test(v)) return v;
  const [y, m] = v.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
}

/** Payment method enum from the API -> Arabic label; unknown values pass through. */
export function getPaymentMethodLabel(method: string): string {
  if (!method) return '—';
  const methods: Record<string, string> = {
    bank_transfer: 'تحويل بنكي',
    cash: 'نقدي',
    card: 'بطاقة',
    online: 'دفع إلكتروني',
    instapay: 'انستا باي',
    INSTAPAY: 'انستا باي',
    vodafone_cash: 'فودافون كاش',
    VODAFONE_CASH: 'فودافون كاش',
    mada: 'مدى',
    apple_pay: 'Apple Pay',
    stc_pay: 'STC Pay',
  };
  return methods[method.toLowerCase()] || method;
}

/** Short Arabic date with Western digits, e.g. «30 نوفمبر 2026». */
export function formatShortDate(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

export function groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const group = String(item[key]);
    groups[group] = [...(groups[group] || []), item];
    return groups;
  }, {} as Record<string, T[]>);
}
