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
import { cn } from '@/lib/utils';
import { Dumbbell, Search, Plus, MoreVertical, Calendar, Users, Trash2 } from 'lucide-react';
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

type ProgramRow = {
  id: string | number;
  title: string;
  traineeName: string;
  clients: number;
  exercises: number;
  daysCount: number;
  daysPerWeek: number;
  difficulty: string;
  createdAt: string;
  active: boolean;
};

type TraineeOption = { id: string; name: string };
type DayDraft = { name: string; focus: string; exercisesText: string };

const fallbackPrograms: ProgramRow[] = [
  {
    id: 1,
    title: 'برنامج بناء العضلات - 12 أسبوع',
    traineeName: '',
    clients: 5,
    exercises: 48,
    daysCount: 5,
    daysPerWeek: 5,
    difficulty: 'متقدم',
    createdAt: '2026-05-01',
    active: true,
  },
  {
    id: 2,
    title: 'برنامج فقدان الوزن - 8 أسابيع',
    traineeName: '',
    clients: 8,
    exercises: 32,
    daysCount: 4,
    daysPerWeek: 4,
    difficulty: 'متوسط',
    createdAt: '2026-04-15',
    active: true,
  },
  {
    id: 3,
    title: 'برنامج التمثيل الغذائي - 6 أسابيع',
    traineeName: '',
    clients: 3,
    exercises: 24,
    daysCount: 3,
    daysPerWeek: 3,
    difficulty: 'مبتدئ',
    createdAt: '2026-04-01',
    active: false,
  },
  {
    id: 4,
    title: 'برنامج اللياقة البدنية - 10 أسابيع',
    traineeName: '',
    clients: 6,
    exercises: 40,
    daysCount: 4,
    daysPerWeek: 4,
    difficulty: 'متقدم',
    createdAt: '2026-03-20',
    active: true,
  },
];

function mapPlan(p: any): ProgramRow {
  const days = p.days || [];
  return {
    id: p.id,
    title: p.title,
    traineeName: p.trainee?.fullName || '',
    clients: p.trainee ? 1 : 0,
    exercises: days.reduce((sum: number, d: any) => sum + (d.exercises?.length || 0), 0),
    daysCount: days.length,
    daysPerWeek: p.daysPerWeek ?? days.length,
    difficulty: 'متوسط',
    createdAt: (p.createdAt || '').slice(0, 10),
    active: p.status ? p.status === 'ACTIVE' : true,
  };
}

export default function CoachTrainingProgramsPage() {
  const [programs, setPrograms] = useState<ProgramRow[]>(fallbackPrograms);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ProgramRow | null>(null);
  const [trainees, setTrainees] = useState<TraineeOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    traineeId: '',
    daysPerWeek: '4',
  });
  const [dayDrafts, setDayDrafts] = useState<DayDraft[]>([
    { name: 'اليوم الأول', focus: '', exercisesText: '' },
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/workout-plans');
        const items = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled && items.length > 0) {
          setPrograms(items.map(mapPlan));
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

  const filteredPrograms = programs.filter(program =>
    program.title.includes(searchQuery) || program.traineeName.includes(searchQuery)
  );

  const updateDay = (idx: number, patch: Partial<DayDraft>) =>
    setDayDrafts((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));

  const handleAddProgram = async () => {
    if (!formData.title.trim()) { toast.error('أدخل اسم البرنامج'); return; }
    if (fromApi && !formData.traineeId) { toast.error('اختر المتدرب'); return; }
    // Parse each day's exercises text (comma / semicolon / newline separated)
    // into exercise objects matching workoutPlanSchema defaults.
    const days = dayDrafts.map((d, i) => ({
      dayNumber: i + 1,
      name: d.name.trim() || `اليوم ${i + 1}`,
      focus: d.focus.trim() || undefined,
      exercises: d.exercisesText
        .split(/[;,\n،]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, sets: 3, reps: '12' })),
    }));
    const payload = {
      title: formData.title.trim(),
      traineeId: formData.traineeId,
      daysPerWeek: Math.min(7, Math.max(1, Number(formData.daysPerWeek) || days.length || 1)),
      days,
    };
    setSaving(true);
    try {
      const created = await api.post<any>('/workout-plans', payload);
      setPrograms((prev) => [mapPlan(created), ...prev]);
      setFromApi(true);
      toast.success('تم إنشاء البرنامج التدريبي');
    } catch (e) {
      if (fromApi) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء البرنامج');
        setSaving(false);
        return;
      }
      // Demo mode: append locally so the UI still works offline.
      setPrograms((prev) => [{
        id: Date.now(),
        title: payload.title,
        traineeName: trainees.find((t) => t.id === payload.traineeId)?.name || '',
        clients: 0,
        exercises: days.reduce((s, d) => s + d.exercises.length, 0),
        daysCount: days.length,
        daysPerWeek: payload.daysPerWeek,
        difficulty: 'متوسط',
        createdAt: new Date().toISOString().slice(0, 10),
        active: true,
      }, ...prev]);
      toast.success('تم إنشاء البرنامج (وضع تجريبي)');
    }
    setSaving(false);
    setFormData({ title: '', traineeId: '', daysPerWeek: '4' });
    setDayDrafts([{ name: 'اليوم الأول', focus: '', exercisesText: '' }]);
    setIsDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (fromApi) {
      try {
        await api.delete(`/workout-plans/${deleteTarget.id}`);
        toast.success('تم حذف البرنامج');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر حذف البرنامج');
        setDeleteTarget(null);
        return;
      }
    }
    setPrograms((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Dumbbell className="w-6 h-6 text-orange-500" />
              البرامج التدريبية
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد البرامج: {programs.length}</p>
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                برنامج جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>إنشاء برنامج تدريبي جديد</DialogTitle>
                <DialogDescription>
                  قم بملء البيانات أدناه لإنشاء برنامج تدريبي جديد
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="program-title" className="text-sm font-medium">اسم البرنامج</Label>
                  <Input
                    id="program-title"
                    placeholder="مثال: برنامج بناء العضلات - 12 أسبوع"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="program-trainee" className="text-sm font-medium">المتدرب</Label>
                  <select
                    id="program-trainee"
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
                <div className="space-y-2">
                  <Label htmlFor="days-per-week" className="text-sm font-medium">أيام التدريب بالأسبوع</Label>
                  <Input
                    id="days-per-week"
                    type="number"
                    min={1}
                    max={7}
                    placeholder="مثال: 4"
                    value={formData.daysPerWeek}
                    onChange={(e) => setFormData({ ...formData, daysPerWeek: e.target.value })}
                    className="rounded-lg"
                  />
                </div>

                {/* Days builder */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">أيام البرنامج والتمارين</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-lg"
                      onClick={() => setDayDrafts((prev) => [...prev, { name: `اليوم ${prev.length + 1}`, focus: '', exercisesText: '' }])}
                    >
                      <Plus className="w-3.5 h-3.5 ml-1" /> إضافة يوم
                    </Button>
                  </div>
                  {dayDrafts.map((day, idx) => (
                    <div key={idx} className="border border-border rounded-xl p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="اسم اليوم (مثال: صدر وترايسبس)"
                          value={day.name}
                          onChange={(e) => updateDay(idx, { name: e.target.value })}
                          className="rounded-lg"
                        />
                        <Input
                          placeholder="التركيز (اختياري)"
                          value={day.focus}
                          onChange={(e) => updateDay(idx, { focus: e.target.value })}
                          className="rounded-lg"
                        />
                        {dayDrafts.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="rounded-lg h-9 w-9 p-0 shrink-0"
                            onClick={() => setDayDrafts((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <Input
                        placeholder="التمارين مفصولة بفاصلة (مثال: ضغط صدر، ضغط علوي، تفتيح)"
                        value={day.exercisesText}
                        onChange={(e) => updateDay(idx, { exercisesText: e.target.value })}
                        className="rounded-lg"
                      />
                      <p className="text-[11px] text-muted-foreground">كل تمرين سيُحفظ بـ 3 مجموعات × 12 تكراراً افتراضياً، ويمكن تعديله لاحقاً.</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddProgram}
                    disabled={saving}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                  >
                    {saving ? 'جاري الإنشاء...' : 'إنشاء البرنامج'}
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
            <p className="text-muted-foreground text-xs mb-1">إجمالي البرامج</p>
            <p className="text-2xl font-black text-foreground">{programs.length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">برامج نشطة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{programs.filter(p => p.active).length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي العملاء</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{programs.reduce((sum, p) => sum + p.clients, 0)}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي التمارين</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{programs.reduce((sum, p) => sum + p.exercises, 0)}</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن برنامج..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-4 pr-10 rounded-xl"
          />
        </div>

        {/* Programs Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">اسم البرنامج</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المستوى</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">أيام الأسبوع</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التمارين</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">العملاء</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPrograms.map((program) => (
                  <tr key={program.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-foreground">
                      {program.title}
                      {program.traineeName && (
                        <span className="block text-xs text-muted-foreground mt-0.5">{program.traineeName} · {program.daysCount} أيام</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        className={cn(
                          'text-xs',
                          program.difficulty === 'مبتدئ' && 'bg-green-500/20 text-green-700 dark:text-green-400',
                          program.difficulty === 'متوسط' && 'bg-orange-500/20 text-orange-700 dark:text-orange-400',
                          program.difficulty === 'متقدم' && 'bg-red-500/20 text-red-700 dark:text-red-400',
                        )}
                      >
                        {program.difficulty}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{program.daysPerWeek}</td>
                    <td className="px-6 py-4 font-medium text-foreground">{program.exercises}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Users className="w-3.5 h-3.5" />
                        {program.clients}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {program.createdAt}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={program.active ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'}>
                        {program.active ? 'نشط' : 'غير نشط'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center">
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
                          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(program)}>حذف</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف البرنامج التدريبي"
        description={`هل أنت متأكد من حذف «${deleteTarget?.title || ''}»؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </CoachLayout>
  );
}
