'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote, ErrorBanner, EmptyState } from '@/components/dashboard/api-feedback';
import { CardGridSkeleton } from '@/components/dashboard/skeletons';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Users, Search, Plus, MoreVertical, Star, Users2, TrendingUp } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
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

type CoachRow = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  specializations: string[];
  // 0 in the profile means "not rated yet" — rendered as '—'.
  rating: number;
  experienceYears: number;
  isAcceptingClients: boolean;
  canDevelopLibrary: boolean;
  status: string;
  role?: string;
  joinDate: string;
};

function mapCoach(u: any): CoachRow {
  return {
    id: u.id,
    name: u.fullName,
    email: u.email,
    avatarUrl: u.avatarUrl || null,
    specializations: Array.isArray(u.coachProfile?.specializations) ? u.coachProfile.specializations : [],
    rating: u.coachProfile?.rating ?? 0,
    experienceYears: u.coachProfile?.experienceYears ?? 0,
    isAcceptingClients: u.coachProfile?.isAcceptingClients ?? true,
    canDevelopLibrary: u.coachProfile?.canDevelopLibrary ?? false,
    status: u.isActive ? 'active' : 'inactive',
    role: u.role || 'COACH',
    joinDate: (u.createdAt || '').slice(0, 10),
  };
}

export default function AdminCoachesPage() {
  const [coaches, setCoaches] = useState<CoachRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CoachRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    specialization: '',
  });

  // Details / edit / clients dialogs
  const [detailsCoach, setDetailsCoach] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [editCoach, setEditCoach] = useState<any>(null);
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [editSpecs, setEditSpecs] = useState('');
  const [editCerts, setEditCerts] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [clientsCoach, setClientsCoach] = useState<CoachRow | null>(null);
  const [coachTrainees, setCoachTrainees] = useState<any[]>([]);
  const [traineesLoading, setTraineesLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/users?role=COACH&limit=100');
        const items = data?.items || [];
        if (!cancelled) setCoaches(items.map(mapCoach));
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const handleToggleStatus = async (coach: CoachRow) => {
    const next = coach.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/users/${coach.id}`, { isActive: next === 'active' });
      toast.success(next === 'active' ? 'تم تفعيل الحساب' : 'تم تعطيل الحساب');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الحالة');
      return;
    }
    setCoaches((prev) => prev.map((c) => (c.id === coach.id ? { ...c, status: next } : c)));
  };

  /** Owner-granted «تطوير المكتبة» permission (spec item 18): only the admin
   *  route may set it — the coach self-service route strips the field. */
  const handleToggleLibrary = async (coach: CoachRow, value: boolean) => {
    try {
      await api.patch(`/coaches/${coach.id}/profile`, { canDevelopLibrary: value });
      toast.success(value ? 'تم منح صلاحية تطوير المكتبة' : 'تم سحب صلاحية تطوير المكتبة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الصلاحية');
      return;
    }
    setCoaches((prev) => prev.map((c) => (c.id === coach.id ? { ...c, canDevelopLibrary: value } : c)));
  };

  /** Accepting-new-clients toggle — consumed by the trainee coach picker
   *  (non-accepting coaches are not offered for new subscriptions). */
  const handleToggleAccepting = async (coach: CoachRow, value: boolean) => {
    try {
      await api.patch(`/coaches/${coach.id}/profile`, { isAcceptingClients: value });
      toast.success(value ? 'المدرب يقبل عملاء جدد الآن' : 'تم إيقاف قبول عملاء جدد لهذا المدرب');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الحالة');
      return;
    }
    setCoaches((prev) => prev.map((c) => (c.id === coach.id ? { ...c, isAcceptingClients: value } : c)));
  };

  const openDetails = async (coach: CoachRow) => {
    setDetailsCoach({ id: coach.id, fullName: coach.name, email: coach.email });
    setDetailsLoading(true);
    try {
      setDetailsCoach(await api.get<any>(`/users/${coach.id}`));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل التفاصيل');
      setDetailsCoach(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const openEdit = async (coach: CoachRow) => {
    try {
      const full = await api.get<any>(`/users/${coach.id}`);
      const cp = full?.coachProfile || {};
      setEditCoach(full);
      setEditForm({
        fullName: full.fullName || '',
        phone: full.phone || '',
        bio: cp.bio || '',
        experienceYears: cp.experienceYears ?? 0,
        isAcceptingClients: cp.isAcceptingClients ?? true,
      });
      setEditSpecs(Array.isArray(cp.specializations) ? cp.specializations.join('، ') : '');
      setEditCerts(Array.isArray(cp.certifications) ? cp.certifications.join('، ') : '');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل بيانات المدرب');
    }
  };

  const saveEdit = async () => {
    if (!editCoach) return;
    if (!String(editForm.fullName || '').trim()) { toast.error('الاسم الكامل مطلوب'); return; }
    setEditSaving(true);
    try {
      await api.patch(`/users/${editCoach.id}`, {
        fullName: String(editForm.fullName).trim(),
        phone: String(editForm.phone || '').trim() || undefined,
      });
      const updatedProfile = await api.patch<any>(`/coaches/${editCoach.id}/profile`, {
        bio: String(editForm.bio || '').trim() || undefined,
        specializations: editSpecs.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        certifications: editCerts.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        experienceYears: Math.max(0, Math.trunc(Number(editForm.experienceYears) || 0)),
        isAcceptingClients: !!editForm.isAcceptingClients,
      });
      setCoaches((prev) => prev.map((c) => (c.id === editCoach.id ? mapCoach({ ...editCoach, fullName: editForm.fullName, phone: editForm.phone, coachProfile: updatedProfile }) : c)));
      toast.success('تم حفظ بيانات المدرب');
      setEditCoach(null);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البيانات');
    } finally {
      setEditSaving(false);
    }
  };

  const openClients = async (coach: CoachRow) => {
    setClientsCoach(coach);
    setCoachTrainees([]);
    setTraineesLoading(true);
    try {
      const data = await api.get<any>(`/coaches/${coach.id}/trainees`);
      setCoachTrainees(Array.isArray(data) ? data : data?.items || []);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل العملاء');
    } finally {
      setTraineesLoading(false);
    }
  };

  const ROLE_OPTIONS = [
    { value: 'TRAINEE', label: 'متدرب' },
    { value: 'COACH', label: 'مدرب' },
    { value: 'ADMIN', label: 'مدير' },
  ];
  const roleLabel = (r?: string) => ROLE_OPTIONS.find((o) => o.value === r)?.label || r || 'مدرب';

  const handleChangeRole = async (coach: CoachRow, role: string) => {
    if ((coach.role || 'COACH') === role) return;
    try {
      await api.patch(`/users/${coach.id}`, { role });
      toast.success('تم تغيير الدور بنجاح');
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        toast.error('تغيير الدور يتطلب صلاحية Super Admin');
      } else {
        toast.error(e instanceof ApiError ? e.message : 'تعذر تغيير الدور');
      }
      return;
    }
    setCoaches((prev) => prev.map((c) => (c.id === coach.id ? { ...c, role } : c)));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      toast.success('تم حذف المدرب');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف المدرب');
      setDeleteTarget(null);
      return;
    }
    setCoaches((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const filteredCoaches = coaches.filter(coach =>
    coach.name.includes(searchQuery) || coach.email.includes(searchQuery)
  );

  const handleAddCoach = async () => {
    if (!formData.name.trim() || !formData.email.trim() || formData.password.length < 8) {
      toast.error('يرجى إدخال الاسم والبريد الإلكتروني وكلمة مرور من 8 أحرف على الأقل');
      return;
    }
    try {
      const created = await api.post<any>('/users', {
        fullName: formData.name,
        email: formData.email,
        password: formData.password,
        role: 'COACH',
        specializations: formData.specialization.trim() ? [formData.specialization.trim()] : [],
      });
      setCoaches((prev) => [mapCoach(created), ...prev]);
      toast.success('تم إنشاء حساب المدرب');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء المدرب');
      return;
    }
    setFormData({ name: '', email: '', password: '', specialization: '' });
    setIsDialogOpen(false);
  };

  const ratedCoaches = coaches.filter((c) => c.rating > 0);
  const avgRating = ratedCoaches.length > 0
    ? (ratedCoaches.reduce((sum, c) => sum + c.rating, 0) / ratedCoaches.length).toFixed(1)
    : '—';

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Users className="w-6 h-6 text-orange-500" />
              إدارة المدربين
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد المدربين: {coaches.length}</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                إضافة مدرب جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>إضافة مدرب جديد</DialogTitle>
                <DialogDescription>
                  قم بملء البيانات أدناه لإضافة مدرب جديد
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="coach-name" className="text-sm font-medium">الاسم الكامل</Label>
                  <Input
                    id="coach-name"
                    placeholder="أدخل اسم المدرب"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="coach-email" className="text-sm font-medium">البريد الإلكتروني</Label>
                  <Input
                    id="coach-email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="coach-password" className="text-sm font-medium">كلمة المرور</Label>
                  <Input
                    id="coach-password"
                    type="password"
                    placeholder="8 أحرف على الأقل"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="specialization" className="text-sm font-medium">التخصص</Label>
                  <Input
                    id="specialization"
                    placeholder="مثال: بناء العضلات، فقدان الوزن"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddCoach}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
                  >
                    إضافة المدرب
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

        {loadError && <ErrorBanner message="تعذر تحميل المدربين من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={() => { setLoading(true); setLoadError(false); setReloadKey((k) => k + 1); }} />}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي المدربين</p>
            <p className="text-2xl font-black text-foreground">{loading ? '—' : (coaches.length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">المدربين النشطين</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{loading ? '—' : (coaches.filter(c => c.status === 'active').length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">يقبلون عملاء جدد</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{loading ? '—' : (coaches.filter(c => c.isAcceptingClients).length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">متوسط التقييم</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{loading ? '—' : (avgRating)}</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن مدرب..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-4 pr-10 rounded-xl"
          />
        </div>

        {/* Coaches Grid */}
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : filteredCoaches.length === 0 && !loadError && (
          <EmptyState title="لا يوجد مدربون لعرضهم" description="عند إضافة عناصر جديدة ستظهر هنا." />
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCoaches.map((coach) => (
            <div key={coach.id} className="bg-card border border-border rounded-2xl p-6 hover:border-orange-300 transition-all">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={coach.avatarUrl || undefined} />
                  <AvatarFallback>{coach.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="rounded-lg">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => openDetails(coach)}>عرض التفاصيل</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openEdit(coach)}>تعديل</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => openClients(coach)}>عرض العملاء</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleToggleStatus(coach)}>
                      {coach.status === 'active' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                    </DropdownMenuItem>
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        تغيير الدور (الحالي: {roleLabel(coach.role)})
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        {ROLE_OPTIONS.map((opt) => (
                          <DropdownMenuItem key={opt.value} onClick={() => handleChangeRole(coach, opt.value)}>
                            {opt.label}{(coach.role || 'COACH') === opt.value ? ' ✓' : ''}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(coach)}>حذف</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Name and Status */}
              <h3 className="font-bold text-foreground mb-1">{coach.name}</h3>
              <div className="flex items-center gap-2 mb-3">
                <Badge className={coach.status === 'active' ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'}>
                  {coach.status === 'active' ? 'نشط' : 'غير نشط'}
                </Badge>
              </div>

              {/* Specializations */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {coach.specializations.map((spec, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    {spec}
                  </Badge>
                ))}
              </div>

              {/* Stats */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Users2 className="w-3.5 h-3.5" />
                    سنوات الخبرة
                  </span>
                  <span className="font-bold text-foreground">{coach.experienceYears}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Star className="w-3.5 h-3.5" />
                    التقييم
                  </span>
                  <span className="font-bold text-orange-600 dark:text-orange-400">
                    {coach.rating > 0 ? `${coach.rating} ⭐` : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="text-muted-foreground">قبول عملاء جدد</span>
                  <Switch
                    checked={coach.isAcceptingClients}
                    onCheckedChange={(v) => handleToggleAccepting(coach, v)}
                    aria-label="قبول عملاء جدد"
                  />
                </div>
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="text-muted-foreground">صلاحية تطوير مكتبة التمارين</span>
                  <Switch
                    checked={coach.canDevelopLibrary}
                    onCheckedChange={(v) => handleToggleLibrary(coach, v)}
                    aria-label="صلاحية تطوير المكتبة"
                  />
                </div>
              </div>

              {/* Contact */}
              <div className="text-xs text-muted-foreground truncate border-t border-border pt-3">
                {coach.email}
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Details dialog */}
      <Dialog open={!!detailsCoach} onOpenChange={(o) => !o && setDetailsCoach(null)}>
        <DialogContent className="rounded-2xl max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تفاصيل المدرب</DialogTitle>
            <DialogDescription>{detailsCoach?.email}</DialogDescription>
          </DialogHeader>
          {detailsLoading ? <LoadingNote /> : detailsCoach ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={detailsCoach.avatarUrl || undefined} />
                  <AvatarFallback>{(detailsCoach.fullName || '?').charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold text-foreground">{detailsCoach.fullName}</p>
                  <p className="text-sm text-muted-foreground">{detailsCoach.phone || 'بدون هاتف'}</p>
                </div>
                <Badge className={cn('mr-auto', detailsCoach.isActive ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400')}>
                  {detailsCoach.isActive ? 'نشط' : 'غير نشط'}
                </Badge>
              </div>
              {detailsCoach.coachProfile?.bio && (
                <div className="rounded-xl bg-secondary/40 p-3 text-sm">
                  <p className="text-muted-foreground text-xs mb-1">نبذة تعريفية</p>
                  <p className="whitespace-pre-wrap">{detailsCoach.coachProfile.bio}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">سنوات الخبرة</p><p className="font-semibold">{detailsCoach.coachProfile?.experienceYears ?? 0}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">التقييم</p><p className="font-semibold">{(detailsCoach.coachProfile?.rating ?? 0) > 0 ? detailsCoach.coachProfile.rating : '—'}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">قبول عملاء جدد</p><p className="font-semibold">{detailsCoach.coachProfile?.isAcceptingClients ? 'نعم' : 'لا'}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">صلاحية تطوير المكتبة</p><p className="font-semibold">{detailsCoach.coachProfile?.canDevelopLibrary ? 'ممنوحة' : 'غير ممنوحة'}</p></div>
              </div>
              {(detailsCoach.coachProfile?.specializations || []).length > 0 && (
                <div>
                  <p className="text-sm font-semibold mb-1.5">التخصصات</p>
                  <div className="flex flex-wrap gap-1.5">{detailsCoach.coachProfile.specializations.map((s: string, i: number) => <Badge key={i} variant="secondary">{s}</Badge>)}</div>
                </div>
              )}
              {(detailsCoach.coachProfile?.certifications || []).length > 0 && (
                <div>
                  <p className="text-sm font-semibold mb-1.5">الشهادات</p>
                  <div className="flex flex-wrap gap-1.5">{detailsCoach.coachProfile.certifications.map((s: string, i: number) => <Badge key={i} variant="secondary">{s}</Badge>)}</div>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editCoach} onOpenChange={(o) => !o && setEditCoach(null)}>
        <DialogContent className="rounded-2xl max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل بيانات المدرب</DialogTitle>
            <DialogDescription>{editCoach?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>الاسم الكامل</Label>
              <Input value={editForm.fullName || ''} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>نبذة تعريفية (تظهر للعملاء عند اختيار المدرب)</Label>
              <textarea value={editForm.bio || ''} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} rows={3} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div className="space-y-2">
              <Label>التخصصات (افصل بفاصلة)</Label>
              <Input value={editSpecs} onChange={(e) => setEditSpecs(e.target.value)} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>الشهادات (افصل بفاصلة)</Label>
              <Input value={editCerts} onChange={(e) => setEditCerts(e.target.value)} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>سنوات الخبرة</Label>
              <Input type="number" value={editForm.experienceYears ?? 0} onChange={(e) => setEditForm({ ...editForm, experienceYears: e.target.value })} className="rounded-lg" />
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
              <Switch checked={!!editForm.isAcceptingClients} onCheckedChange={(v) => setEditForm({ ...editForm, isAcceptingClients: v })} />
              <Label className="flex-1">يقبل عملاء جدد</Label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={saveEdit} disabled={editSaving} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">{editSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</Button>
              <Button onClick={() => setEditCoach(null)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Clients dialog */}
      <Dialog open={!!clientsCoach} onOpenChange={(o) => !o && setClientsCoach(null)}>
        <DialogContent className="rounded-2xl max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>عملاء {clientsCoach?.name}</DialogTitle>
            <DialogDescription>المتدربون المسندون لهذا المدرب حالياً.</DialogDescription>
          </DialogHeader>
          {traineesLoading ? <LoadingNote /> : coachTrainees.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">لا يوجد عملاء مسندون لهذا المدرب بعد</p>
          ) : (
            <div className="space-y-2">
              {coachTrainees.map((t: any) => (
                <div key={t.id} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={t.avatarUrl || undefined} />
                    <AvatarFallback>{(t.fullName || '?').charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{t.fullName}</p>
                    <p className="text-xs text-muted-foreground truncate">{t.email}</p>
                  </div>
                  <span className="mr-auto text-xs text-muted-foreground">
                    {t.traineeProfile?.currentWeight != null ? `${t.traineeProfile.currentWeight} كجم` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف المدرب"
        description={`هل أنت متأكد من حذف ${deleteTarget?.name || ''}؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
