'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, formatShortDate } from '@/lib/utils';
import { Users, Search, Filter, Plus, MoreVertical, Mail, Phone, Calendar, TrendingUp, X } from 'lucide-react';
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
  // The list response carries the assigned coach's ID only — no coach name.
  coachId: string | null;
  currentWeight: number | null;
  targetWeight: number | null;
};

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

export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/users?role=TRAINEE&limit=100');
        const items = data?.items || [];
        if (!cancelled) setClients(items.map(mapClient));
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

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

  const currentMonth = new Date().toISOString().slice(0, 7);
  const joinedThisMonth = clients.filter((c) => c.joinDate.startsWith(currentMonth)).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Users className="w-6 h-6 text-orange-500" />
              إدارة العملاء
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد العملاء: {clients.length}</p>
            {loading && <div className="mt-2"><LoadingNote /></div>}
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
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
                  <Input
                    id="name"
                    placeholder="أدخل اسم العميل"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">البريد الإلكتروني</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">رقم الهاتف</Label>
                  <Input
                    id="phone"
                    placeholder="+966..."
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">كلمة المرور</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="8 أحرف على الأقل"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="rounded-lg"
                  />
                  <p className="text-xs text-muted-foreground">يتم إسناد المدرب للعميل لاحقاً من إدارة المدربين.</p>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddClient}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                  >
                    إضافة العميل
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

        {loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            تعذر تحميل العملاء من الخادم — تحقق من الاتصال وحاول مجدداً.
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي العملاء</p>
            <p className="text-2xl font-black text-foreground">{clients.length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">العملاء النشطون</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{clients.filter(c => c.status === 'active').length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">العملاء غير النشطين</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{clients.filter(c => c.status === 'inactive').length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">انضموا هذا الشهر</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{joinedThisMonth}</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن عميل..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 rounded-xl border border-border bg-card text-foreground cursor-pointer"
          >
            <option value="all">جميع الحالات</option>
            <option value="active">نشط</option>
            <option value="inactive">غير نشط</option>
          </select>
        </div>

        {/* Clients Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">العميل</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">البريد الإلكتروني</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">تاريخ الانضمام</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المدرب</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الوزن</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-muted-foreground">
                      {loading ? 'جاري تحميل البيانات...' : loadError ? 'تعذر تحميل البيانات من الخادم' : 'لا يوجد عملاء لعرضهم'}
                    </td>
                  </tr>
                )}
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={client.avatarUrl || undefined} />
                          <AvatarFallback>{client.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-foreground">{client.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{client.email}</td>
                    <td className="px-6 py-4 text-muted-foreground flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatShortDate(client.joinDate)}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{client.coachId ? 'مُسند' : 'غير مُسند'}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {client.currentWeight != null || client.targetWeight != null
                        ? `${client.currentWeight ?? '—'} → ${client.targetWeight ?? '—'} كجم`
                        : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={client.status === 'active' ? 'bg-green-500/20 text-green-700 dark:text-green-400 border-green-200' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-200'}>
                        {client.status === 'active' ? 'نشط' : 'غير نشط'}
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
                          <DropdownMenuItem>عرض التفاصيل</DropdownMenuItem>
                          <DropdownMenuItem>تعديل</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>عرض الرسائل</DropdownMenuItem>
                          <DropdownMenuItem>عرض التقدم</DropdownMenuItem>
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
