'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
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
  id: string | number;
  name: string;
  email: string;
  phone: string;
  joinDate: string;
  status: string;
  role?: string;
  coach: string;
  progress: number;
  currentWeight: number;
  targetWeight: number;
};

const fallbackClients: ClientRow[] = [
  {
    id: 1,
    name: 'أحمد محمد',
    email: 'ahmed@example.com',
    phone: '+966501234567',
    joinDate: '2026-05-01',
    status: 'active',
    coach: 'فاطمة علي',
    progress: 65,
    currentWeight: 86,
    targetWeight: 75,
  },
  {
    id: 2,
    name: 'سارة خالد',
    email: 'sara@example.com',
    phone: '+966502345678',
    joinDate: '2026-04-15',
    status: 'active',
    coach: 'محمود سالم',
    progress: 45,
    currentWeight: 72,
    targetWeight: 65,
  },
  {
    id: 3,
    name: 'محمود سالم',
    email: 'mahmoud@example.com',
    phone: '+966503456789',
    joinDate: '2026-03-20',
    status: 'inactive',
    coach: 'أحمد محمد',
    progress: 80,
    currentWeight: 68,
    targetWeight: 80,
  },
  {
    id: 4,
    name: 'ليلى عمر',
    email: 'layla@example.com',
    phone: '+966504567890',
    joinDate: '2026-05-10',
    status: 'active',
    coach: 'فاطمة علي',
    progress: 25,
    currentWeight: 92,
    targetWeight: 70,
  },
  {
    id: 5,
    name: 'عمر حسن',
    email: 'omar@example.com',
    phone: '+966505678901',
    joinDate: '2026-04-05',
    status: 'active',
    coach: 'محمود سالم',
    progress: 55,
    currentWeight: 95,
    targetWeight: 85,
  },
];

export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientRow[]>(fallbackClients);
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    coach: '',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/users?role=TRAINEE&limit=100');
        const items = data?.items || [];
        if (!cancelled && items.length > 0) {
          setClients(items.map((u: any) => ({
            id: u.id,
            name: u.fullName,
            email: u.email,
            phone: u.phone || '',
            joinDate: (u.createdAt || '').slice(0, 10),
            status: u.isActive ? 'active' : 'inactive',
            role: u.role || 'TRAINEE',
            coach: '',
            progress: 0,
            currentWeight: u.traineeProfile?.currentWeight ?? 0,
            targetWeight: u.traineeProfile?.targetWeight ?? 0,
          })));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleToggleStatus = async (client: ClientRow) => {
    const next = client.status === 'active' ? 'inactive' : 'active';
    if (fromApi) {
      try {
        await api.patch(`/users/${client.id}`, { isActive: next === 'active' });
        toast.success(next === 'active' ? 'تم تفعيل الحساب' : 'تم تعطيل الحساب');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الحالة');
        return;
      }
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
    if (fromApi) {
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
    }
    setClients((prev) => prev.map((c) => (c.id === client.id ? { ...c, role } : c)));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (fromApi) {
      try {
        await api.delete(`/users/${deleteTarget.id}`);
        toast.success('تم حذف العميل');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر حذف العميل');
        setDeleteTarget(null);
        return;
      }
    }
    setClients((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch = client.name.includes(searchQuery) || client.email.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || client.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleAddClient = () => {
    console.log('Adding new client:', formData);
    setFormData({ name: '', email: '', phone: '', coach: '' });
    setIsDialogOpen(false);
  };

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
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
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
                  <Label htmlFor="coach" className="text-sm font-medium">اختر المدرب</Label>
                  <select
                    id="coach"
                    value={formData.coach}
                    onChange={(e) => setFormData({ ...formData, coach: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    <option value="">-- اختر مدرب --</option>
                    <option value="أحمد محمد">أحمد محمد</option>
                    <option value="فاطمة علي">فاطمة علي</option>
                    <option value="محمود سالم">محمود سالم</option>
                  </select>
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
            <p className="text-muted-foreground text-xs mb-1">متوسط التقدم</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
              {Math.round(clients.reduce((sum, c) => sum + c.progress, 0) / clients.length)}%
            </p>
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
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التقدم</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src="https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=80" />
                          <AvatarFallback>{client.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-foreground">{client.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{client.email}</td>
                    <td className="px-6 py-4 text-muted-foreground flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5" />
                      {client.joinDate}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{client.coach}</td>
                    <td className="px-6 py-4 text-muted-foreground">{client.currentWeight} → {client.targetWeight} كجم</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-orange-500"
                            style={{ width: `${client.progress}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-foreground">{client.progress}%</span>
                      </div>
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
