'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { useEffect, useRef, useState } from 'react';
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
import { Dumbbell, Search, Plus, MoreVertical, Calendar, Trash2, Pencil, BookOpen, Copy, GripVertical, ChevronUp, ChevronDown, Eye } from 'lucide-react';
import { LibraryExercisePicker, PdfPlanField, muscleLabel, type LibraryExercise } from '@/components/dashboard/library-picker';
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

type ProgramRow = {
  id: string;
  title: string;
  traineeId: string;
  traineeName: string;
  status: PlanStatus;
  exercises: number;
  daysCount: number;
  daysPerWeek: number;
  createdAt: string;
};

type TraineeOption = { id: string; name: string };

type ExerciseDraft = {
  name: string;
  sets: string;
  reps: string;
  restSeconds: string;
  muscleGroupsText: string;
  notes: string;
  videoUrl: string;
  imageUrl: string;
  libraryExerciseId: string;
};

type DayDraft = {
  name: string;
  focus: string;
  exercises: ExerciseDraft[];
};

type PlanForm = {
  title: string;
  description: string;
  traineeId: string;
  status: PlanStatus;
  daysPerWeek: string;
  startDate: string;
  endDate: string;
  pdfUrl: string;
};

const STATUS_LABELS: Record<PlanStatus, string> = {
  DRAFT: 'مسودة',
  ACTIVE: 'نشط',
  ARCHIVED: 'مؤرشف',
};

const STATUS_BADGE: Record<PlanStatus, string> = {
  DRAFT: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
  ACTIVE: 'bg-green-500/20 text-green-700 dark:text-green-400',
  ARCHIVED: 'bg-secondary text-muted-foreground',
};

/* --------------------------------- helpers -------------------------------- */

const emptyExercise = (): ExerciseDraft => ({
  name: '', sets: '3', reps: '12', restSeconds: '60', muscleGroupsText: '', notes: '', videoUrl: '', imageUrl: '', libraryExerciseId: '',
});

const emptyDay = (name = ''): DayDraft => ({ name, focus: '', exercises: [emptyExercise()] });

function mapPlan(p: any): ProgramRow {
  const days = p.days || [];
  return {
    id: p.id,
    title: p.title,
    traineeId: p.traineeId || p.trainee?.id || '',
    traineeName: p.trainee?.fullName || '',
    status: (p.status as PlanStatus) || 'ACTIVE',
    exercises: days.reduce((sum: number, d: any) => sum + (d.exercises?.length || 0), 0),
    daysCount: days.length,
    daysPerWeek: p.daysPerWeek ?? days.length,
    createdAt: (p.createdAt || '').slice(0, 10),
  };
}

/** Map a full API plan (GET /workout-plans/:id) into editor drafts. */
function planToDrafts(p: any): { form: PlanForm; days: DayDraft[] } {
  return {
    form: {
      title: p.title || '',
      description: p.description || '',
      traineeId: p.traineeId || p.trainee?.id || '',
      status: (p.status as PlanStatus) || 'ACTIVE',
      daysPerWeek: String(p.daysPerWeek ?? (p.days?.length || 4)),
      startDate: (p.startDate || '').slice(0, 10),
      endDate: (p.endDate || '').slice(0, 10),
      pdfUrl: p.pdfUrl || '',
    },
    days: (p.days || []).map((d: any) => ({
      name: d.name || '',
      focus: d.focus || '',
      exercises: (d.exercises || []).map((e: any) => ({
        name: e.name || '',
        sets: e.sets != null ? String(e.sets) : '3',
        reps: e.reps != null ? String(e.reps) : '12',
        restSeconds: e.restSeconds != null ? String(e.restSeconds) : '60',
        muscleGroupsText: Array.isArray(e.muscleGroups) ? e.muscleGroups.join('، ') : '',
        notes: e.notes || '',
        videoUrl: e.videoUrl || '',
        imageUrl: e.imageUrl || '',
        libraryExerciseId: e.libraryExerciseId || '',
      })),
    })),
  };
}

const selectCls =
  'w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground text-sm';
const numInputCls = 'rounded-lg h-9 px-2 text-sm';

/* ---------------------------------- page ---------------------------------- */

export default function CoachTrainingProgramsPage() {
  const [programs, setPrograms] = useState<ProgramRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ProgramRow | null>(null);
  const [dupTarget, setDupTarget] = useState<ProgramRow | null>(null);
  const [dupTraineeId, setDupTraineeId] = useState('');
  const [duplicating, setDuplicating] = useState(false);
  // Drag-reorder of exercises inside a day (armed only from the grip handle
  // so text inputs stay selectable; ↑/↓ buttons cover touch screens).
  const dragRef = useRef<{ day: number; idx: number } | null>(null);
  const [dragArm, setDragArm] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [trainees, setTrainees] = useState<TraineeOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorLoading, setEditorLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PlanForm>({
    title: '', description: '', traineeId: '', status: 'ACTIVE', daysPerWeek: '4', startDate: '', endDate: '', pdfUrl: '',
  });
  const [pickerTarget, setPickerTarget] = useState<{ day: number; ex: number } | null>(null);
  const [days, setDays] = useState<DayDraft[]>([emptyDay('اليوم الأول')]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/workout-plans');
        const items = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled) setPrograms(items.map(mapPlan));
      } catch {
        if (!cancelled) setLoadError('تعذر تحميل البرامج التدريبية من الخادم.');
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

  const filteredPrograms = programs.filter(
    (program) => program.title.includes(searchQuery) || program.traineeName.includes(searchQuery)
  );

  /* ------------------------------ editor logic ----------------------------- */

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: '', description: '', traineeId: '', status: 'ACTIVE', daysPerWeek: '4', startDate: '', endDate: '', pdfUrl: '' });
    setDays([emptyDay('اليوم الأول')]);
    setEditorOpen(true);
  };

  const openEdit = async (program: ProgramRow) => {
    setEditorLoading(true);
    try {
      const full = await api.get<any>(`/workout-plans/${program.id}`);
      const { form: f, days: d } = planToDrafts(full);
      setForm(f);
      setDays(d.length ? d : [emptyDay('اليوم الأول')]);
      setEditingId(program.id);
      setEditorOpen(true);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل البرنامج للتعديل');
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
    if (editId) { void openEdit({ id: editId } as ProgramRow); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDay = (idx: number, patch: Partial<DayDraft>) =>
    setDays((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));

  const updateExercise = (dayIdx: number, exIdx: number, patch: Partial<ExerciseDraft>) =>
    setDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? { ...d, exercises: d.exercises.map((e, j) => (j === exIdx ? { ...e, ...patch } : e)) }
          : d
      )
    );

  const moveExercise = (dayIdx: number, from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    setDays((prev) =>
      prev.map((d, i) => {
        if (i !== dayIdx || to >= d.exercises.length) return d;
        const arr = [...d.exercises];
        const [item] = arr.splice(from, 1);
        arr.splice(to, 0, item);
        return { ...d, exercises: arr };
      })
    );
  };

  const handleDuplicate = async () => {
    if (!dupTarget || !dupTraineeId) return;
    setDuplicating(true);
    try {
      const created = await api.post<any>(`/workout-plans/${dupTarget.id}/duplicate`, { traineeId: dupTraineeId });
      const row = mapPlan(created);
      setPrograms((prev) => [row, ...prev]);
      setDupTarget(null);
      setDupTraineeId('');
      toast.success('تم نسخ البرنامج كمسودة للمتدرب الجديد — عدّل فيه ثم اضغط «إظهار الخطة للمتدرب»');
      void openEdit(row);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر نسخ البرنامج');
    } finally {
      setDuplicating(false);
    }
  };

  const handleSave = async (statusOverride?: PlanStatus) => {
    if (form.title.trim().length < 2) { toast.error('أدخل اسم البرنامج (حرفان على الأقل)'); return; }
    if (!editingId && !form.traineeId) { toast.error('اختر المتدرب'); return; }

    const daysPayload = days
      .filter((d) => d.name.trim() || d.exercises.some((e) => e.name.trim()))
      .map((d, i) => ({
        dayNumber: i + 1,
        weekNumber: 1,
        name: d.name.trim() || `اليوم ${i + 1}`,
        focus: d.focus.trim() || undefined,
        exercises: d.exercises
          .filter((e) => e.name.trim())
          .map((e, j) => ({
            name: e.name.trim(),
            sets: Math.max(1, Math.round(Number(e.sets) || 3)),
            reps: e.reps.trim() || '10',
            restSeconds: Math.max(0, Math.round(Number(e.restSeconds) || 0)),
            muscleGroups: e.muscleGroupsText
              .split(/[,،]/)
              .map((s) => s.trim())
              .filter(Boolean),
            notes: e.notes.trim() || undefined,
            videoUrl: e.videoUrl.trim() || undefined,
            imageUrl: e.imageUrl.trim() || undefined,
            libraryExerciseId: e.libraryExerciseId || undefined,
            sortOrder: j,
          })),
      }));

    const payload: Record<string, unknown> = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      status: statusOverride ?? form.status,
      daysPerWeek: Math.min(7, Math.max(1, Math.round(Number(form.daysPerWeek) || daysPayload.length || 1))),
      days: daysPayload,
      pdfUrl: form.pdfUrl || null,
    };
    if (form.startDate) payload.startDate = new Date(form.startDate).toISOString();
    if (form.endDate) payload.endDate = new Date(form.endDate).toISOString();
    if (!editingId) payload.traineeId = form.traineeId;

    setSaving(true);
    try {
      if (editingId) {
        const updated = await api.patch<any>(`/workout-plans/${editingId}`, payload);
        setPrograms((prev) => prev.map((p) => (p.id === editingId ? mapPlan(updated) : p)));
        if (statusOverride) setForm((f) => ({ ...f, status: statusOverride }));
        toast.success(statusOverride === 'ACTIVE' ? 'تم نشر البرنامج — أصبح ظاهرًا للمتدرب الآن' : 'تم حفظ تعديلات البرنامج التدريبي');
      } else {
        const created = await api.post<any>('/workout-plans', payload);
        setPrograms((prev) => [mapPlan(created), ...prev]);
        toast.success('تم إنشاء البرنامج التدريبي');
      }
      setEditorOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البرنامج');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/workout-plans/${deleteTarget.id}`);
      toast.success('تم حذف البرنامج');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف البرنامج');
      setDeleteTarget(null);
      return;
    }
    setPrograms((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const totalExercises = days.reduce((sum, d) => sum + d.exercises.filter((e) => e.name.trim()).length, 0);

  /* --------------------------------- render -------------------------------- */

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Dumbbell className="w-6 h-6 text-orange-500" />
              البرامج التدريبية
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد البرامج: {programs.length}</p>
          </div>
          <Button onClick={openCreate} className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
            <Plus className="w-4 h-4 ml-2" />
            برنامج جديد
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي البرامج</p>
            <p className="text-2xl font-black text-foreground">{loading ? '—' : (programs.length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">برامج نشطة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{loading ? '—' : (programs.filter(p => p.status === 'ACTIVE').length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">عملاء لديهم برامج</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{loading ? '—' : (new Set(programs.map((p) => p.traineeId).filter(Boolean)).size)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي التمارين</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{loading ? '—' : (programs.reduce((sum, p) => sum + p.exercises, 0))}</p>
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
                  <th className="px-6 py-3 text-right font-semibold text-foreground">أيام الأسبوع</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التمارين</th>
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
                    <td className="px-6 py-4 text-muted-foreground">{program.daysPerWeek}</td>
                    <td className="px-6 py-4 font-medium text-foreground">{program.exercises}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {program.createdAt}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={STATUS_BADGE[program.status]}>{STATUS_LABELS[program.status]}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-lg"
                          disabled={editorLoading}
                          onClick={() => openEdit(program)}
                        >
                          <Pencil className="w-3.5 h-3.5 ml-1" /> تعديل
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="rounded-lg">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            <DropdownMenuItem onClick={() => openEdit(program)}>
                              <Pencil className="w-4 h-4 ml-2" /> تعديل
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { setDupTarget(program); setDupTraineeId(''); }}>
                              <Copy className="w-4 h-4 ml-2" /> نسخ لمتدرب آخر
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(program)}>
                              <Trash2 className="w-4 h-4 ml-2" /> حذف
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filteredPrograms.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-muted-foreground">
                      {programs.length === 0 ? 'لا توجد برامج تدريبية بعد — أنشئ أول برنامج من زر «برنامج جديد»' : 'لا توجد نتائج مطابقة للبحث'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ------------------------------ Plan builder ------------------------------ */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="rounded-2xl max-w-4xl w-[95vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'تعديل البرنامج التدريبي' : 'إنشاء برنامج تدريبي جديد'}</DialogTitle>
            <DialogDescription>
              صمّم أيام التدريب والتمارين بالمجموعات والتكرارات وفترات الراحة لكل تمرين.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {/* Plan fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="wp-title" className="text-sm font-medium">اسم البرنامج</Label>
                <Input
                  id="wp-title"
                  placeholder="مثال: برنامج بناء العضلات — 12 أسبوع"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wp-trainee" className="text-sm font-medium">المتدرب</Label>
                <select
                  id="wp-trainee"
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
                  <p className="text-xs text-muted-foreground">لا يمكن تغيير المتدرب بعد إنشاء البرنامج.</p>
                ) : trainees.length === 0 ? (
                  <p className="text-xs text-muted-foreground">لا يوجد متدربون مرتبطون بك بعد.</p>
                ) : null}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="wp-desc" className="text-sm font-medium">الوصف (اختياري)</Label>
                <Textarea
                  id="wp-desc"
                  placeholder="هدف البرنامج، مرحلته، أو إرشادات عامة للمتدرب..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="rounded-lg"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="wp-status" className="text-sm font-medium">الحالة</Label>
                  <select
                    id="wp-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as PlanStatus })}
                    className={selectCls}
                  >
                    <option value="DRAFT">مسودة</option>
                    <option value="ACTIVE">نشط</option>
                    <option value="ARCHIVED">مؤرشف</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wp-dpw" className="text-sm font-medium">أيام التدريب بالأسبوع</Label>
                  <Input
                    id="wp-dpw"
                    type="number" min={1} max={7}
                    value={form.daysPerWeek}
                    onChange={(e) => setForm({ ...form, daysPerWeek: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <PdfPlanField pdfUrl={form.pdfUrl} onChange={(url) => setForm({ ...form, pdfUrl: url })} label="نسخة PDF من البرنامج (اختياري)" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="wp-start" className="text-sm font-medium">تاريخ البدء</Label>
                  <Input
                    id="wp-start"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wp-end" className="text-sm font-medium">تاريخ الانتهاء</Label>
                  <Input
                    id="wp-end"
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Days builder */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-bold">أيام التدريب والتمارين</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => setDays((prev) => [...prev, emptyDay(`اليوم ${prev.length + 1}`)])}
                >
                  <Plus className="w-3.5 h-3.5 ml-1" /> إضافة يوم
                </Button>
              </div>

              {days.map((day, di) => (
                <div key={di} className="border border-border rounded-2xl p-4 space-y-3 bg-secondary/20">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold bg-orange-500/[0.15] text-orange-600 dark:text-orange-400 rounded-lg px-2 py-1.5 shrink-0">
                      اليوم {di + 1}
                    </span>
                    <Input
                      placeholder="اسم اليوم (مثال: صدر وترايسبس)"
                      value={day.name}
                      onChange={(e) => updateDay(di, { name: e.target.value })}
                      className="rounded-lg flex-1 min-w-[140px]"
                    />
                    <Input
                      placeholder="التركيز (مثال: قوة / تضخيم)"
                      value={day.focus}
                      onChange={(e) => updateDay(di, { focus: e.target.value })}
                      className="rounded-lg flex-1 min-w-[120px]"
                    />
                    {days.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="rounded-lg h-9 w-9 p-0 shrink-0"
                        onClick={() => setDays((prev) => prev.filter((_, i) => i !== di))}
                        title="حذف اليوم"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>

                  {/* Exercises */}
                  <div className="space-y-3">
                    {day.exercises.map((ex, ei) => (
                      <div
                        key={ei}
                        draggable={dragArm === `${di}:${ei}`}
                        onDragStart={(e) => { dragRef.current = { day: di, idx: ei }; e.dataTransfer.effectAllowed = 'move'; }}
                        onDragOver={(e) => { e.preventDefault(); if (dragRef.current?.day === di) setDragOver(`${di}:${ei}`); }}
                        onDrop={(e) => { e.preventDefault(); const src = dragRef.current; if (src && src.day === di) moveExercise(di, src.idx, ei); dragRef.current = null; setDragOver(null); setDragArm(null); }}
                        onDragEnd={() => { dragRef.current = null; setDragOver(null); setDragArm(null); }}
                        className={`border rounded-xl p-3 space-y-2 bg-card ${dragOver === `${di}:${ei}` ? 'border-orange-500' : 'border-border/70'}`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col shrink-0">
                            <button type="button" className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none" onClick={() => moveExercise(di, ei, ei - 1)} disabled={ei === 0} title="نقل التمرين لأعلى"><ChevronUp className="w-3.5 h-3.5" /></button>
                            <button type="button" className="text-muted-foreground hover:text-foreground disabled:opacity-30 leading-none" onClick={() => moveExercise(di, ei, ei + 1)} disabled={ei === day.exercises.length - 1} title="نقل التمرين لأسفل"><ChevronDown className="w-3.5 h-3.5" /></button>
                          </div>
                          <button
                            type="button"
                            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
                            onMouseDown={() => setDragArm(`${di}:${ei}`)}
                            title="اسحب لإعادة ترتيب التمرين"
                          >
                            <GripVertical className="w-4 h-4" />
                          </button>
                          <Input
                            placeholder="اسم التمرين (مثال: ضغط صدر بالبار)"
                            value={ex.name}
                            onChange={(e) => updateExercise(di, ei, { name: e.target.value })}
                            className="rounded-lg flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="rounded-lg h-9 shrink-0 text-xs"
                            onClick={() => setPickerTarget({ day: di, ex: ei })}
                            title="اختيار من مكتبة التمارين المرجعية"
                          >
                            <BookOpen className="w-3.5 h-3.5 ml-1" />
                            المكتبة
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="rounded-lg h-9 w-9 p-0 shrink-0"
                            onClick={() =>
                              setDays((prev) =>
                                prev.map((d, i) =>
                                  i === di ? { ...d, exercises: d.exercises.filter((_, j) => j !== ei) } : d
                                )
                              )
                            }
                            title="حذف التمرين"
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                        {ex.libraryExerciseId && (
                          <p className="text-[11px] text-green-600 dark:text-green-400 font-semibold">✓ من مكتبة التمارين — الصورة والاسم جاهزان، ويمكنك تعديل الصورة لهذه الخطة فقط بالأسفل</p>
                        )}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          <div className="space-y-1">
                            <Label className="text-[11px] text-muted-foreground">المجموعات</Label>
                            <Input
                              type="number" min={1} placeholder="3"
                              value={ex.sets}
                              onChange={(e) => updateExercise(di, ei, { sets: e.target.value })}
                              className={numInputCls + ' w-full'}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-muted-foreground">التكرارات</Label>
                            <Input
                              placeholder="12 أو 8-10"
                              value={ex.reps}
                              onChange={(e) => updateExercise(di, ei, { reps: e.target.value })}
                              className={numInputCls + ' w-full'}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-muted-foreground">الراحة (ثانية)</Label>
                            <Input
                              type="number" min={0} placeholder="60"
                              value={ex.restSeconds}
                              onChange={(e) => updateExercise(di, ei, { restSeconds: e.target.value })}
                              className={numInputCls + ' w-full'}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-muted-foreground">العضلات المستهدفة</Label>
                            <Input
                              placeholder="صدر، ترايسبس"
                              value={ex.muscleGroupsText}
                              onChange={(e) => updateExercise(di, ei, { muscleGroupsText: e.target.value })}
                              className={numInputCls + ' w-full'}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <Input
                            placeholder="ملاحظات (اختياري — مثال: انزل ببطء)"
                            value={ex.notes}
                            onChange={(e) => updateExercise(di, ei, { notes: e.target.value })}
                            className={numInputCls + ' w-full'}
                          />
                          <Input
                            placeholder="رابط فيديو الشرح (اختياري)"
                            value={ex.videoUrl}
                            onChange={(e) => updateExercise(di, ei, { videoUrl: e.target.value })}
                            className={numInputCls + ' w-full'}
                            dir="ltr"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          {ex.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <LightboxImage src={ex.imageUrl} alt={ex.name} className="w-11 h-11 rounded-lg object-cover border border-border shrink-0" />
                          )}
                          <Input
                            placeholder="رابط صورة التمرين (اختياري — تُجلب تلقائياً من المكتبة ويمكن تغييرها لهذه الخطة)"
                            value={ex.imageUrl}
                            onChange={(e) => updateExercise(di, ei, { imageUrl: e.target.value })}
                            className={numInputCls + ' w-full flex-1'}
                            dir="ltr"
                          />
                        </div>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-lg"
                      onClick={() =>
                        setDays((prev) =>
                          prev.map((d, i) => (i === di ? { ...d, exercises: [...d.exercises, emptyExercise()] } : d))
                        )
                      }
                    >
                      <Plus className="w-3.5 h-3.5 ml-1" /> إضافة تمرين
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary + actions */}
            <div className="sticky bottom-0 bg-card border border-border rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-bold">
                <span className="text-muted-foreground font-medium">ملخص البرنامج:</span>
                <span>{days.length} أيام</span>
                <span className="text-orange-600 dark:text-orange-400">{totalExercises} تمرين</span>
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
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
                >
                  {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'إنشاء البرنامج'}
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
            <DialogTitle>نسخ البرنامج لمتدرب آخر</DialogTitle>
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
              <Button onClick={() => void handleDuplicate()} disabled={!dupTraineeId || duplicating} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
                {duplicating ? 'جاري النسخ...' : 'نسخ وفتح في المحرر'}
              </Button>
              <Button onClick={() => setDupTarget(null)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف البرنامج التدريبي"
        description={`هل أنت متأكد من حذف «${deleteTarget?.title || ''}»؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      {/* Shared reference-library picker (spec item 18) */}
      <LibraryExercisePicker
        open={pickerTarget !== null}
        onOpenChange={(v) => { if (!v) setPickerTarget(null); }}
        onPick={(lib: LibraryExercise) => {
          if (!pickerTarget) return;
          updateExercise(pickerTarget.day, pickerTarget.ex, {
            name: lib.nameAr,
            muscleGroupsText: muscleLabel(lib.muscleGroup),
            imageUrl: lib.imageStartUrl || '',
            videoUrl: lib.videoUrl || '',
            libraryExerciseId: lib.id,
          });
          toast.success(`تم اختيار «${lib.nameAr}» من المكتبة`);
        }}
      />
    </CoachLayout>
  );
}
