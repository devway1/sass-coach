'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle2, Dumbbell, Heart, Home, Scale } from 'lucide-react';

export const GOAL_OPTIONS = [
  { value: 'FAT_LOSS', label: 'حرق الدهون' },
  { value: 'MUSCLE_GAIN', label: 'بناء العضلات' },
  { value: 'BODY_RECOMPOSITION', label: 'إعادة تشكيل الجسم' },
  { value: 'FITNESS', label: 'لياقة عامة' },
  { value: 'COMPETITION', label: 'تحضير بطولات' },
];

export const ACTIVITY_OPTIONS = [
  { value: 'SEDENTARY', label: 'خامل (عمل مكتبي)' },
  { value: 'LIGHT', label: 'نشاط خفيف' },
  { value: 'MODERATE', label: 'نشاط متوسط' },
  { value: 'ACTIVE', label: 'نشاط عالٍ' },
  { value: 'VERY_ACTIVE', label: 'نشاط عالٍ جداً' },
];

export const FIELD_LABELS: Record<string, string> = {
  age: 'العمر', gender: 'الجنس', currentWeight: 'الوزن الحالي', targetWeight: 'الوزن المستهدف',
  height: 'الطول', goal: 'الهدف', activityLevel: 'مستوى النشاط', chronicDiseases: 'الأمراض المزمنة',
  injuries: 'الإصابات', surgeries: 'العمليات الجراحية', medications: 'الأدوية', foodAllergies: 'حساسية الطعام',
  currentlyTraining: 'هل تتدرب حالياً', country: 'الدولة', city: 'المدينة', bodyFatPercentage: 'نسبة الدهون',
  workplace: 'طبيعة العمل', sleepHours: 'ساعات النوم', mealsPerDay: 'عدد الوجبات', waterLiters: 'شرب الماء',
  stressLevel: 'مستوى التوتر', trainingYears: 'سنوات التدريب', trainingLocation: 'مكان التدريب',
  availableEquipment: 'المعدات المتاحة',
};

const HEALTH_FIELDS = ['chronicDiseases', 'injuries', 'surgeries', 'medications', 'foodAllergies'] as const;

interface Props {
  /** Called after a successful save (parent can refresh completeness/banner). */
  onSaved?: () => void;
  /** Hide the section headers (embedded compact use). */
  compact?: boolean;
}

/**
 * Full trainee «بيانات التغذية والجيم» form — every TraineeProfile field,
 * loaded from and saved to the backend (PATCH /auth/me), with completeness
 * state from GET /trainees/me/completeness. Used by the settings tab and
 * the profile page.
 */
export function TraineeDataForm({ onSaved }: Props) {
  const [form, setForm] = useState<Record<string, any>>({});
  const [equipmentText, setEquipmentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [completeness, setCompleteness] = useState<any>(null);

  const load = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [me, comp] = await Promise.all([
        api.get<any>('/auth/me'),
        api.get<any>('/trainees/me/completeness').catch(() => null),
      ]);
      const tp = me?.traineeProfile || {};
      // Registration stored workplace as a code (office/home/...); show its Arabic label.
      const WORKPLACE_LABELS: Record<string, string> = { office: 'مكتبي', standing: 'وقوف', field: 'ميداني', home: 'من المنزل' };
      if (typeof tp.workplace === 'string' && WORKPLACE_LABELS[tp.workplace]) tp.workplace = WORKPLACE_LABELS[tp.workplace];
      setForm({ ...tp });
      setEquipmentText(Array.isArray(tp.availableEquipment) ? tp.availableEquipment.join('، ') : '');
      setCompleteness(comp);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const set = (field: string, value: any) => setForm((prev) => ({ ...prev, [field]: value }));

  const num = (field: string) => {
    const v = form[field];
    return v === null || v === undefined ? '' : String(v);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      const numericFields = ['age', 'currentWeight', 'targetWeight', 'height', 'bodyFatPercentage', 'sleepHours', 'mealsPerDay', 'waterLiters', 'trainingYears'];
      for (const f of numericFields) {
        const raw = form[f];
        if (raw === '' || raw === null || raw === undefined) continue;
        const n = Number(raw);
        if (Number.isFinite(n)) payload[f] = f === 'age' || f === 'mealsPerDay' ? Math.trunc(n) : n;
      }
      const stringFields = ['country', 'city', 'chronicDiseases', 'injuries', 'surgeries', 'medications', 'foodAllergies', 'workplace', 'stressLevel', 'trainingLocation'];
      for (const f of stringFields) {
        const raw = form[f];
        if (typeof raw === 'string' && raw.trim()) payload[f] = raw.trim();
      }
      if (form.gender) payload.gender = form.gender;
      if (form.goal) payload.goal = form.goal;
      if (form.activityLevel) payload.activityLevel = form.activityLevel;
      payload.currentlyTraining = !!form.currentlyTraining;
      payload.availableEquipment = equipmentText.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
      await api.patch('/auth/me', payload);
      toast.success('تم حفظ بياناتك بنجاح');
      await load();
      onSaved?.();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البيانات');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground py-6 text-center">جاري تحميل بياناتك...</p>;
  if (loadError) {
    return (
      <div className="text-center py-6 space-y-3">
        <p className="text-sm text-destructive">تعذر تحميل بياناتك من الخادم</p>
        <Button size="sm" variant="outline" onClick={load}>إعادة المحاولة</Button>
      </div>
    );
  }

  const missingEssential: string[] = completeness?.missingEssential || [];
  const missingOther: string[] = completeness?.missingOther || [];

  const numberField = (field: string, label: string, step = 'any') => (
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        {label}
        {missingEssential.includes(field) && <span className="text-destructive text-xs mr-1">(مطلوب)</span>}
      </Label>
      <Input type="number" step={step} value={num(field)} onChange={(e) => set(field, e.target.value)} className="rounded-lg" />
    </div>
  );

  const textField = (field: string, label: string, withNoneButton = false) => (
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        {label}
        {missingEssential.includes(field) && <span className="text-destructive text-xs mr-1">(مطلوب)</span>}
      </Label>
      <div className="flex gap-2">
        <Input value={form[field] || ''} onChange={(e) => set(field, e.target.value)} className="rounded-lg" placeholder={withNoneButton ? 'اكتب التفاصيل أو اختر «لا يوجد»' : ''} />
        {withNoneButton && (
          <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-lg" onClick={() => set(field, 'لا يوجد')}>
            لا يوجد
          </Button>
        )}
      </div>
    </div>
  );

  const selectField = (field: string, label: string, options: { value: string; label: string }[]) => (
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        {label}
        {missingEssential.includes(field) && <span className="text-destructive text-xs mr-1">(مطلوب)</span>}
      </Label>
      <select
        value={form[field] || ''}
        onChange={(e) => set(field, e.target.value)}
        className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
      >
        <option value="">اختر...</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Completeness banner */}
      {completeness && (
        <div className={`rounded-xl border p-4 flex items-start gap-3 ${completeness.isComplete ? 'border-green-500/30 bg-green-500/10' : 'border-amber-500/30 bg-amber-500/10'}`}>
          {completeness.isComplete
            ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
            : <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />}
          <div className="text-sm">
            <p className="font-bold text-foreground">اكتمال البيانات: {completeness.percent}%</p>
            {!completeness.isComplete && (
              <p className="text-muted-foreground mt-1">
                الناقص: {[...missingEssential, ...missingOther].map((f) => FIELD_LABELS[f] || f).join('، ')}
              </p>
            )}
            {completeness.isComplete && <p className="text-muted-foreground mt-1">بياناتك مكتملة — مدربك يقدر يبني لك أفضل خطة.</p>}
          </div>
        </div>
      )}

      {/* Measurements & goal */}
      <div className="space-y-4">
        <h3 className="font-bold text-foreground flex items-center gap-2"><Scale className="w-4 h-4 text-orange-500" /> القياسات والهدف</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {numberField('age', 'العمر', '1')}
          {selectField('gender', 'الجنس', [{ value: 'MALE', label: 'ذكر' }, { value: 'FEMALE', label: 'أنثى' }])}
          {numberField('currentWeight', 'الوزن الحالي (كجم)')}
          {numberField('targetWeight', 'الوزن المستهدف (كجم)')}
          {numberField('height', 'الطول (سم)')}
          {numberField('bodyFatPercentage', 'نسبة الدهون %')}
          {selectField('goal', 'الهدف', GOAL_OPTIONS)}
          {selectField('activityLevel', 'مستوى النشاط', ACTIVITY_OPTIONS)}
        </div>
      </div>

      {/* Health */}
      <div className="space-y-4">
        <h3 className="font-bold text-foreground flex items-center gap-2"><Heart className="w-4 h-4 text-orange-500" /> الحالة الصحية</h3>
        <p className="text-xs text-muted-foreground">لازم تجاوب على كل بند — لو ما عندكش حاجة اختر «لا يوجد».</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {HEALTH_FIELDS.map((f) => (
            <div key={f}>{textField(f, FIELD_LABELS[f], true)}</div>
          ))}
        </div>
      </div>

      {/* Lifestyle */}
      <div className="space-y-4">
        <h3 className="font-bold text-foreground flex items-center gap-2"><Home className="w-4 h-4 text-orange-500" /> نمط الحياة</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {textField('country', 'الدولة')}
          {textField('city', 'المدينة')}
          {textField('workplace', 'طبيعة العمل')}
          {textField('stressLevel', 'مستوى التوتر')}
          {numberField('sleepHours', 'ساعات النوم يومياً')}
          {numberField('mealsPerDay', 'عدد الوجبات يومياً', '1')}
          {numberField('waterLiters', 'شرب الماء (لتر/يوم)')}
        </div>
      </div>

      {/* Training */}
      <div className="space-y-4">
        <h3 className="font-bold text-foreground flex items-center gap-2"><Dumbbell className="w-4 h-4 text-orange-500" /> التدريب</h3>
        <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
          <Switch checked={!!form.currentlyTraining} onCheckedChange={(v) => set('currentlyTraining', v)} />
          <div className="flex-1">
            <p className="font-medium text-foreground">هل تتدرب حالياً؟</p>
            <p className="text-xs text-muted-foreground mt-1">أخبر مدربك إن كنت نشطاً تدريبياً الآن</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {numberField('trainingYears', 'سنوات التدريب')}
          {textField('trainingLocation', 'مكان التدريب (جيم / منزل)')}
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">المعدات المتاحة (افصل بينها بفاصلة)</Label>
          <Input value={equipmentText} onChange={(e) => setEquipmentText(e.target.value)} className="rounded-lg" placeholder="أثقال حرة، أجهزة، حبال مقاومة..." />
          {Array.isArray(form.availableEquipment) && form.availableEquipment.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {form.availableEquipment.map((eq: string) => <Badge key={eq} variant="secondary" className="text-xs">{eq}</Badge>)}
            </div>
          )}
        </div>
      </div>

      <Button onClick={handleSave} disabled={saving} className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
        {saving ? 'جاري الحفظ...' : 'حفظ بيانات التغذية والجيم'}
      </Button>
    </div>
  );
}
