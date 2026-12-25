'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote, ErrorBanner } from '@/components/dashboard/api-feedback';
import { TableSkeletonRows } from '@/components/dashboard/skeletons';
import { CancelSubscriptionDialog, cancelledByLabel } from '@/components/dashboard/cancel-subscription-dialog';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { GOAL_OPTIONS, ACTIVITY_OPTIONS, FIELD_LABELS } from '@/components/dashboard/trainee-data-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, formatShortDate } from '@/lib/utils';
import { Users, Search, Plus, MoreVertical, Calendar, MessageSquare, TrendingUp, Eye, Pencil } from 'lucide-react';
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

type ClientRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  joinDate: string;
  status: string;
  role?: string;
  coachId: string | null;
  currentWeight: number | null;
  targetWeight: number | null;
};

type CoachOption = { id: string; name: string };

function mapClient(u: any): ClientRow {
  return {
    id: u.id,
    name: u.fullName,
    email: u.email,
    phone: u.phone || '',
    avatarUrl: u.avatarUrl || null,
    joinDate: (u.createdAt || '').slice(0, 10),
    status: u.isActive ? 'active' : 'inactive',
    role: u.role || 'TRAINEE',
    coachId: u.traineeProfile?.coachId ?? null,
    currentWeight: u.traineeProfile?.currentWeight ?? null,
    targetWeight: u.traineeProfile?.targetWeight ?? null,
  };
}

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'ذكر' },
  { value: 'FEMALE', label: 'أنثى' },
];
const STRESS_OPTIONS = ['منخفض', 'متوسط', 'مرتفع'];
const NUMERIC_FIELDS = ['age', 'currentWeight', 'targetWeight', 'height', 'bodyFatPercentage', 'sleepHours', 'mealsPerDay', 'waterLiters', 'trainingYears'];
const STRING_FIELDS = ['country', 'city', 'chronicDiseases', 'injuries', 'surgeries', 'medications', 'foodAllergies', 'workplace', 'stressLevel', 'trainingLocation'];

export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [coaches, setCoaches] = useState<CoachOption[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });

  // Details / edit / messages / progress dialogs
  const [detailsUser, setDetailsUser] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [editEquipment, setEditEquipment] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [messagesClient, setMessagesClient] = useState<ClientRow | null>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [openConversation, setOpenConversation] = useState<any>(null);
  const [conversationMessages, setConversationMessages] = useState<any[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [progressClient, setProgressClient] = useState<ClientRow | null>(null);
  const [subCancelTarget, setSubCancelTarget] = useState<any | null>(null);
  const [progress, setProgress] = useState<any>(null);
  const [progressLoading, setProgressLoading] = useState(false);

  const loadClients = async () => {
    try {
      const data = await api.get<any>('/users?role=TRAINEE&limit=100');
      setClients((data?.items || []).map(mapClient));
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
    (async () => {
      try {
        const data = await api.get<any>('/users?role=COACH&limit=100');
        setCoaches((data?.items || []).map((c: any) => ({ id: c.id, name: c.fullName })));
      } catch { /* coach names are an enhancement; the list still works */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const coachName = (id: string | null) => (id ? coaches.find((c) => c.id === id)?.name || 'مُسند' : 'غير مُسند');

  const handleToggleStatus = async (client: ClientRow) => {
    const next = client.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/users/${client.id}`, { isActive: next === 'active' });
      toast.success(next === 'active' ? 'تم تفعيل الحساب' : 'تم تعطيل الحساب');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الحالة');
      return;
    }
    setClients((prev) => prev.map((c) => (c.id === client.id ? { ...c, status: next } : c)));
  };

  const ROLE_OPTIONS = [
    { value: 'TRAINEE', label: 'متدرب' },
    { value: 'COACH', label: 'مدرب' },
    { value: 'ADMIN', label: 'مدير' },
  ];
  const roleLabel = (r?: string) => ROLE_OPTIONS.find((o) => o.value === r)?.label || r || 'متدرب';

  const handleChangeRole = async (client: ClientRow, role: string) => {
    if ((client.role || 'TRAINEE') === role) return;
    try {
      await api.patch(`/users/${client.id}`, { role });
      toast.success('تم تغيير الدور بنجاح');
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        toast.error('تغيير الدور يتطلب صلاحية Super Admin');
      } else {
        toast.error(e instanceof ApiError ? e.message : 'تعذر تغيير الدور');
      }
      return;
    }
    setClients((prev) => prev.map((c) => (c.id === client.id ? { ...c, role } : c)));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      toast.success('تم حذف العميل');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف العميل');
      setDeleteTarget(null);
      return;
    }
    setClients((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch = client.name.includes(searchQuery) || client.email.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || client.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleAddClient = async () => {
    if (!formData.name.trim() || !formData.email.trim() || formData.password.length < 8) {
      toast.error('يرجى إدخال الاسم والبريد الإلكتروني وكلمة مرور من 8 أحرف على الأقل');
      return;
    }
    try {
      const created = await api.post<any>('/users', {
        fullName: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
        password: formData.password,
        role: 'TRAINEE',
      });
      setClients((prev) => [mapClient(created), ...prev]);
      toast.success('تم إنشاء حساب العميل');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء العميل');
      return;
    }
    setFormData({ name: '', email: '', phone: '', password: '' });
    setIsDialogOpen(false);
  };

  // ---- Details ----
  const openDetails = async (client: ClientRow) => {
    setDetailsUser({ id: client.id, fullName: client.name, email: client.email });
    setDetailsLoading(true);
    try {
      const full = await api.get<any>(`/users/${client.id}`);
      setDetailsUser(full);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل التفاصيل');
      setDetailsUser(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  // ---- Edit (account + every trainee-profile field + coach assignment) ----
  const openEdit = async (client: ClientRow) => {
    try {
      const full = await api.get<any>(`/users/${client.id}`);
      const tp = full?.traineeProfile || {};
      setEditUser(full);
      setEditForm({
        fullName: full.fullName || '',
        phone: full.phone || '',
        coachId: tp.coachId || '',
        gender: tp.gender || '',
        goal: tp.goal || '',
        activityLevel: tp.activityLevel || '',
        currentlyTraining: !!tp.currentlyTraining,
        ...Object.fromEntries([...NUMERIC_FIELDS, ...STRING_FIELDS].map((f) => [f, tp[f] ?? ''])),
      });
      setEditEquipment(Array.isArray(tp.availableEquipment) ? tp.availableEquipment.join('، ') : '');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل بيانات العميل');
    }
  };

  const saveEdit = async () => {
    if (!editUser) return;
    if (!String(editForm.fullName || '').trim()) { toast.error('الاسم الكامل مطلوب'); return; }
    setEditSaving(true);
    try {
      const payload: Record<string, any> = {
        fullName: String(editForm.fullName).trim(),
        phone: String(editForm.phone || '').trim() || undefined,
        coachId: editForm.coachId ? editForm.coachId : null,
        currentlyTraining: !!editForm.currentlyTraining,
        availableEquipment: editEquipment.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
      };
      for (const f of NUMERIC_FIELDS) {
        const raw = editForm[f];
        if (raw === '' || raw === null || raw === undefined) continue;
        const n = Number(raw);
        if (Number.isFinite(n)) payload[f] = f === 'age' || f === 'mealsPerDay' ? Math.trunc(n) : n;
      }
      for (const f of STRING_FIELDS) {
        const raw = editForm[f];
        if (typeof raw === 'string' && raw.trim()) payload[f] = raw.trim();
      }
      if (editForm.gender) payload.gender = editForm.gender;
      if (editForm.goal) payload.goal = editForm.goal;
      if (editForm.activityLevel) payload.activityLevel = editForm.activityLevel;
      const updated = await api.patch<any>(`/users/${editUser.id}`, payload);
      setClients((prev) => prev.map((c) => (c.id === editUser.id ? mapClient(updated) : c)));
      toast.success('تم حفظ بيانات العميل');
      setEditUser(null);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البيانات');
    } finally {
      setEditSaving(false);
    }
  };

  // ---- Messages (admin view of the trainee's conversations) ----
  const openMessages = async (client: ClientRow) => {
    setMessagesClient(client);
    setOpenConversation(null);
    setConversationMessages([]);
    setConversations([]);
    setConversationsLoading(true);
    try {
      const data = await api.get<any>('/conversations?limit=100');
      const items = Array.isArray(data) ? data : data?.items || [];
      setConversations(items.filter((c: any) => c.traineeId === client.id));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل المحادثات');
    } finally {
      setConversationsLoading(false);
    }
  };

  const openConversationMessages = async (conv: any) => {
    setOpenConversation(conv);
    setMessagesLoading(true);
    try {
      const data = await api.get<any>(`/conversations/${conv.id}/messages?limit=100`);
      setConversationMessages(Array.isArray(data) ? data : data?.items || []);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل الرسائل');
    } finally {
      setMessagesLoading(false);
    }
  };

  // ---- Progress ----
  const openProgress = async (client: ClientRow) => {
    setProgressClient(client);
    setProgress(null);
    setProgressLoading(true);
    try {
      const data = await api.get<any>(`/trainees/${client.id}/progress`);
      setProgress(data);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل التقدم');
    } finally {
      setProgressLoading(false);
    }
  };

  const currentMonth = new Date().toISOString().slice(0, 7);
  const joinedThisMonth = clients.filter((c) => c.joinDate.startsWith(currentMonth)).length;
  const setF = (field: string, value: any) => setEditForm((prev) => ({ ...prev, [field]: value }));

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Users className="w-6 h-6 text-orange-500" />
              إدارة العملاء
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد العملاء: {clients.length}</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                إضافة عميل جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>إضافة عميل جديد</DialogTitle>
                <DialogDescription>
                  قم بملء البيانات أدناه لإضافة عميل جديد
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">الاسم الكامل</Label>
                  <Input id="name" placeholder="أدخل اسم العميل" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">البريد الإلكتروني</Label>
                  <Input id="email" type="email" placeholder="أدخل البريد الإلكتروني" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">رقم الهاتف</Label>
                  <Input id="phone" placeholder="+966..." value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">كلمة المرور</Label>
                  <Input id="password" type="password" placeholder="8 أحرف على الأقل" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="rounded-lg" />
                  <p className="text-xs text-muted-foreground">يمكنك إسناد مدرب للعميل وتعديل كل بياناته من «تعديل» في قائمة إجراءات العميل.</p>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button onClick={handleAddClient} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">إضافة العميل</Button>
                  <Button onClick={() => setIsDialogOpen(false)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loadError && <ErrorBanner message="تعذر تحميل العملاء من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={loadClients} />}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي العملاء</p>
            <p className="text-2xl font-black text-foreground">{loading ? '—' : (clients.length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">العملاء النشطون</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{loading ? '—' : (clients.filter(c => c.status === 'active').length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">العملاء غير النشطين</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{loading ? '—' : (clients.filter(c => c.status === 'inactive').length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">انضموا هذا الشهر</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{loading ? '—' : (joinedThisMonth)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">غير مُسند</p>
            {/* Same predicate as the coach column: «غير مُسند» ⇔ no coachId. */}
            <p className="text-2xl font-black text-purple-600 dark:text-purple-400">{loading ? '—' : (clients.filter(c => !c.coachId).length)}</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input placeholder="ابحث عن عميل..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-4 pr-10 rounded-xl" />
          </div>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 rounded-xl border border-border bg-card text-foreground cursor-pointer">
            <option value="all">جميع الحالات</option>
            <option value="active">نشط</option>
            <option value="inactive">غير نشط</option>
          </select>
        </div>

        {/* Clients Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-muted-foreground">العميل</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-muted-foreground">البريد الإلكتروني</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-muted-foreground">تاريخ الانضمام</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-muted-foreground">المدرب</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-muted-foreground">الوزن</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-muted-foreground">الحالة</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center text-[13px] font-bold text-muted-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <TableSkeletonRows cols={7} />
                ) : filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                      لا يوجد عملاء لعرضهم
                    </td>
                  </tr>
                )}
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={client.avatarUrl || undefined} />
                          <AvatarFallback>{client.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-foreground">{client.name}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground" dir="ltr" style={{textAlign:'right'}}>{client.email}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatShortDate(client.joinDate)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">{coachName(client.coachId)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">
                      {client.currentWeight != null || client.targetWeight != null
                        ? `${client.currentWeight ?? '—'} → ${client.targetWeight ?? '—'} كجم`
                        : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <Badge className={client.status === 'active' ? 'bg-green-500/20 text-green-700 dark:text-green-400 border-green-200' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-200'}>
                        {client.status === 'active' ? 'نشط' : 'غير نشط'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="rounded-lg">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuItem onClick={() => openDetails(client)}><Eye className="w-4 h-4 ml-2" />عرض التفاصيل</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(client)}><Pencil className="w-4 h-4 ml-2" />تعديل</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => openMessages(client)}><MessageSquare className="w-4 h-4 ml-2" />عرض الرسائل</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openProgress(client)}><TrendingUp className="w-4 h-4 ml-2" />عرض التقدم</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleToggleStatus(client)}>
                            {client.status === 'active' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                          </DropdownMenuItem>
                          <DropdownMenuSub>
                            <DropdownMenuSubTrigger>
                              تغيير الدور (الحالي: {roleLabel(client.role)})
                            </DropdownMenuSubTrigger>
                            <DropdownMenuSubContent>
                              {ROLE_OPTIONS.map((opt) => (
                                <DropdownMenuItem key={opt.value} onClick={() => handleChangeRole(client, opt.value)}>
                                  {opt.label}{(client.role || 'TRAINEE') === opt.value ? ' ✓' : ''}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuSubContent>
                          </DropdownMenuSub>
                          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(client)}>حذف</DropdownMenuItem>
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

      {/* Details dialog */}
      <Dialog open={!!detailsUser} onOpenChange={(o) => !o && setDetailsUser(null)}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تفاصيل العميل</DialogTitle>
            <DialogDescription>{detailsUser?.email}</DialogDescription>
          </DialogHeader>
          {detailsLoading ? (
            <LoadingNote />
          ) : detailsUser ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={detailsUser.avatarUrl || undefined} />
                  <AvatarFallback>{(detailsUser.fullName || '?').charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold text-foreground">{detailsUser.fullName}</p>
                  <p className="text-sm text-muted-foreground">{detailsUser.phone || 'بدون هاتف'} · انضم {formatShortDate((detailsUser.createdAt || '').slice(0, 10))}</p>
                </div>
                <Badge className={cn('mr-auto', detailsUser.isActive ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400')}>
                  {detailsUser.isActive ? 'نشط' : 'غير نشط'}
                </Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">المدرب المسند</p><p className="font-semibold">{coachName(detailsUser.traineeProfile?.coachId ?? null)}</p></div>
                {Object.entries(FIELD_LABELS).map(([key, label]) => {
                  const v = detailsUser.traineeProfile?.[key];
                  let display: string = '—';
                  if (key === 'gender') display = GENDER_OPTIONS.find((g) => g.value === v)?.label || '—';
                  else if (key === 'goal') display = GOAL_OPTIONS.find((g) => g.value === v)?.label || '—';
                  else if (key === 'activityLevel') display = ACTIVITY_OPTIONS.find((g) => g.value === v)?.label || '—';
                  else if (key === 'currentlyTraining') display = v ? 'نعم' : 'لا';
                  else if (Array.isArray(v)) display = v.length ? v.join('، ') : '—';
                  else if (v !== null && v !== undefined && v !== '') display = String(v);
                  return (
                    <div key={key} className="rounded-xl bg-secondary/40 p-3">
                      <p className="text-muted-foreground text-xs mb-1">{label}</p>
                      <p className="font-semibold break-words">{display}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editUser} onOpenChange={(o) => !o && setEditUser(null)}>
        <DialogContent className="rounded-2xl max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل بيانات العميل</DialogTitle>
            <DialogDescription>{editUser?.email} — كل الحقول تُحفظ فعلياً في ملف العميل.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>الاسم الكامل</Label>
              <Input value={editForm.fullName || ''} onChange={(e) => setF('fullName', e.target.value)} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input value={editForm.phone || ''} onChange={(e) => setF('phone', e.target.value)} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <Label>المدرب المسند</Label>
              <select value={editForm.coachId || ''} onChange={(e) => setF('coachId', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground">
                <option value="">بدون مدرب</option>
                {coaches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>الجنس</Label>
              <select value={editForm.gender || ''} onChange={(e) => setF('gender', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground">
                <option value="">غير محدد</option>
                {GENDER_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>الهدف</Label>
              <select value={editForm.goal || ''} onChange={(e) => setF('goal', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground">
                <option value="">غير محدد</option>
                {GOAL_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>مستوى النشاط</Label>
              <select value={editForm.activityLevel || ''} onChange={(e) => setF('activityLevel', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground">
                <option value="">غير محدد</option>
                {ACTIVITY_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            {NUMERIC_FIELDS.map((f) => (
              <div key={f} className="space-y-2">
                <Label>{FIELD_LABELS[f]}</Label>
                <Input type="number" value={editForm[f] ?? ''} onChange={(e) => setF(f, e.target.value)} className="rounded-lg" />
              </div>
            ))}
            {STRING_FIELDS.map((f) => (
              <div key={f} className="space-y-2">
                <Label>{FIELD_LABELS[f]}</Label>
                {f === 'stressLevel' ? (
                  <select value={editForm[f] || ''} onChange={(e) => setF(f, e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground">
                    <option value="">غير محدد</option>
                    {STRESS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    {editForm[f] && !STRESS_OPTIONS.includes(editForm[f]) && <option value={editForm[f]}>{editForm[f]}</option>}
                  </select>
                ) : (
                  <Input value={editForm[f] || ''} onChange={(e) => setF(f, e.target.value)} className="rounded-lg" />
                )}
              </div>
            ))}
            <div className="space-y-2">
              <Label>المعدات المتاحة (افصل بفاصلة)</Label>
              <Input value={editEquipment} onChange={(e) => setEditEquipment(e.target.value)} className="rounded-lg" />
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
              <Switch checked={!!editForm.currentlyTraining} onCheckedChange={(v) => setF('currentlyTraining', v)} />
              <Label className="flex-1">هل تتدرب حالياً</Label>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={saveEdit} disabled={editSaving} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
              {editSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </Button>
            <Button onClick={() => setEditUser(null)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Messages dialog */}
      <Dialog open={!!messagesClient} onOpenChange={(o) => !o && setMessagesClient(null)}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>محادثات {messagesClient?.name}</DialogTitle>
            <DialogDescription>عرض للقراءة فقط — محادثات العميل مع مدربيه.</DialogDescription>
          </DialogHeader>
          {conversationsLoading ? <LoadingNote /> : openConversation ? (
            <div className="space-y-3">
              <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setOpenConversation(null)}>→ كل المحادثات</Button>
              {messagesLoading ? <LoadingNote /> : conversationMessages.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">لا توجد رسائل في هذه المحادثة</p>
              ) : (
                <div className="space-y-2">
                  {conversationMessages.map((m: any) => (
                    <div key={m.id} className={cn('rounded-xl px-3 py-2 text-sm max-w-[85%]', m.senderId === messagesClient?.id ? 'bg-secondary/60' : 'bg-orange-500/10 mr-auto')}>
                      <p className="text-[11px] text-muted-foreground mb-0.5">{m.senderId === messagesClient?.id ? messagesClient?.name : (openConversation.coach?.fullName || 'المدرب')} · {new Date(m.createdAt).toLocaleString('ar-EG')}</p>
                      <p className="break-words">{m.content || (m.type === 'IMAGE' ? '📷 صورة' : '')}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : conversations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">لا توجد محادثات لهذا العميل بعد</p>
          ) : (
            <div className="space-y-2">
              {conversations.map((c: any) => (
                <button key={c.id} onClick={() => openConversationMessages(c)} className="w-full text-right rounded-xl border border-border px-4 py-3 hover:bg-secondary/30 transition-colors">
                  <p className="font-semibold text-sm">مع المدرب: {c.coach?.fullName || '—'}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">آخر نشاط: {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleString('ar-EG') : '—'}</p>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Progress dialog */}
      <Dialog open={!!progressClient} onOpenChange={(o) => !o && setProgressClient(null)}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تقدم {progressClient?.name}</DialogTitle>
            <DialogDescription>ملخص المتابعات الأسبوعية وتطور الوزن والاشتراكات.</DialogDescription>
          </DialogHeader>
          {progressLoading ? <LoadingNote /> : progress ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">عدد المتابعات</p><p className="font-black text-lg">{progress.summary?.checkInsCount ?? 0}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">وزن البداية</p><p className="font-black text-lg">{progress.summary?.startWeight ?? '—'}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">الوزن الحالي</p><p className="font-black text-lg">{progress.summary?.currentWeight ?? '—'}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-muted-foreground text-xs mb-1">التغير</p><p className="font-black text-lg">{progress.summary?.weightChange ?? 0} كجم</p></div>
              </div>
              {(progress.weightSeries || []).length > 0 && (
                <div>
                  <p className="font-semibold text-sm mb-2">سجل الوزن</p>
                  <div className="space-y-1 text-sm">
                    {progress.weightSeries.map((w: any, i: number) => (
                      <div key={i} className="flex justify-between rounded-lg bg-secondary/30 px-3 py-1.5">
                        <span>الأسبوع {w.week}</span>
                        <span className="text-muted-foreground">{formatShortDate(String(w.date).slice(0, 10))}</span>
                        <span className="font-semibold">{w.weight} كجم{w.bodyFat != null ? ` · دهون ${w.bodyFat}%` : ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(progress.subscriptions || []).length > 0 && (
                <div>
                  <p className="font-semibold text-sm mb-2">الاشتراكات</p>
                  <div className="space-y-2 text-sm">
                    {progress.subscriptions.map((s: any) => {
                      const statusAr: Record<string, string> = { ACTIVE: 'نشط', PENDING: 'قيد التفعيل', CANCELLED: 'ملغي', EXPIRED: 'منتهي' };
                      return (
                        <div key={s.id} className="rounded-lg bg-secondary/30 px-3 py-2 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{s.package?.name || 'باقة'}{s.coach?.fullName ? ` · المدرب: ${s.coach.fullName}` : ''}</span>
                            <span className="flex items-center gap-2">
                              <span className="text-muted-foreground">{statusAr[s.status] || s.status}</span>
                              {(s.status === 'ACTIVE' || s.status === 'PENDING') && (
                                <Button size="sm" variant="outline" className="h-7 rounded-lg text-red-500 border-red-200 hover:bg-red-50 text-xs" onClick={() => setSubCancelTarget(s)}>
                                  إلغاء الاشتراك
                                </Button>
                              )}
                            </span>
                          </div>
                          {s.startDate && (
                            <p className="text-xs text-muted-foreground">
                              من {formatShortDate(s.startDate)}{(s.endDate || s.cancelledAt) ? ` إلى ${formatShortDate(s.endDate || s.cancelledAt)}` : ''}
                            </p>
                          )}
                          {s.status === 'CANCELLED' && s.cancelledByRole && (
                            <p className="text-xs text-muted-foreground">
                              أُلغي بواسطة: {cancelledByLabel(s)}{s.cancelledAt ? ` · ${formatShortDate(s.cancelledAt)}` : ''}
                            </p>
                          )}
                          {s.status === 'CANCELLED' && s.cancellationReason && (
                            <p className="text-xs">سبب الإلغاء: {s.cancellationReason}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {(progress.photos || []).length > 0 && (
                <p className="text-sm text-muted-foreground">صور التقدم المرفوعة: {progress.photos.length} صورة</p>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">لا توجد بيانات تقدم بعد</p>
          )}
        </DialogContent>
      </Dialog>

      <CancelSubscriptionDialog
        open={!!subCancelTarget}
        onOpenChange={(o) => { if (!o) setSubCancelTarget(null); }}
        subscriptionId={subCancelTarget?.id ?? null}
        packageName={subCancelTarget?.package?.name}
        onCancelled={() => { if (progressClient) openProgress(progressClient); }}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف العميل"
        description={`هل أنت متأكد من حذف ${deleteTarget?.name || ''}؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
