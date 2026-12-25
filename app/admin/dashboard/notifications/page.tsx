'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/dashboard/api-feedback';
import { TableSkeletonRows } from '@/components/dashboard/skeletons';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { formatShortDate } from '@/lib/utils';
import { Bell, Search, Plus, CheckCheck, Info, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type NotifType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';

type NotifRow = {
  id: string | number;
  title: string;
  message: string;
  type: NotifType;
  isRead: boolean;
  createdAt: string;
};

type UserOption = { id: string; fullName: string; email: string };

const TYPE_META: Record<NotifType, { label: string; className: string }> = {
  SUCCESS: { label: 'نجاح', className: 'bg-green-500/20 text-green-700 dark:text-green-400' },
  WARNING: { label: 'تنبيه', className: 'bg-orange-500/20 text-orange-700 dark:text-orange-400' },
  ERROR: { label: 'خطأ', className: 'bg-red-500/20 text-red-700 dark:text-red-400' },
  INFO: { label: 'معلومة', className: 'bg-blue-500/20 text-blue-700 dark:text-blue-400' },
};

function normalizeType(t: string): NotifType {
  const v = (t || '').toUpperCase();
  if (v === 'SUCCESS' || v === 'WARNING' || v === 'ERROR' || v === 'INFO') return v;
  return 'INFO';
}

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<NotifRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'INFO' as NotifType,
    audience: 'all' as 'all' | 'trainees' | 'coaches' | 'user',
    userId: '',
    category: 'campaigns',
  });

  const CATEGORY_OPTIONS = [
    { value: 'campaigns', label: 'حملات وعروض' },
    { value: 'system', label: 'النظام' },
    { value: 'plans', label: 'الخطط' },
    { value: 'messages', label: 'الرسائل' },
    { value: 'payment', label: 'الدفع' },
  ];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/notifications');
        const items = data?.items || (Array.isArray(data) ? data : []);
        if (!cancelled) {
          setNotifications(items.map((n: any) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: normalizeType(n.type),
            isRead: !!n.isRead,
            createdAt: (n.createdAt || '').slice(0, 10),
          })));
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    // Recipients for the create form
    (async () => {
      try {
        const data = await api.get<any>('/users?limit=100');
        const items = data?.items || [];
        if (!cancelled) {
          setUsers(items.map((u: any) => ({ id: u.id, fullName: u.fullName, email: u.email })));
        }
      } catch { /* recipient list stays empty; "all" will report an error on send */ }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const handleMarkRead = async (notif: NotifRow) => {
    if (notif.isRead) return;
    try {
      await api.patch(`/notifications/${notif.id}/read`);
      toast.success('تم تحديد الإشعار كمقروء');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الإشعار');
      return;
    }
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
  };

  /** Server-side broadcast: ONE request fans out to the audience, and each
   *  recipient's notification preferences gate delivery (skipped count is
   *  reported back honestly). Campaigns also email users who opted in. */
  const handleAddNotification = async () => {
    if (!formData.title.trim() || !formData.message.trim()) {
      toast.error('يرجى إدخال عنوان الإشعار والرسالة');
      return;
    }
    if (formData.audience === 'user' && !formData.userId) {
      toast.error('اختر المستخدم المستلم');
      return;
    }
    setSending(true);
    try {
      const result = await api.post<any>('/notifications/broadcast', {
        audience: formData.audience,
        userId: formData.audience === 'user' ? formData.userId : undefined,
        title: formData.title.trim(),
        message: formData.message.trim(),
        type: formData.type,
        category: formData.category,
      });
      toast.success(`تم الإرسال إلى ${result.sent} من ${result.total} مستخدم${result.skipped > 0 ? ` — تم تخطي ${result.skipped} بسبب إعدادات إشعاراتهم` : ''}`);
      setFormData({ title: '', message: '', type: 'INFO', audience: 'all', userId: '', category: 'campaigns' });
      setIsDialogOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال الإشعار');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (notif: NotifRow) => {
    try {
      await api.delete(`/notifications/${notif.id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== notif.id));
      toast.success('تم حذف الإشعار');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الإشعار');
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    const matchesSearch = notif.title.includes(searchQuery) || notif.message.includes(searchQuery);
    const matchesType = filterType === 'all' || notif.type === filterType;
    return matchesSearch && matchesType;
  });

  const totalCount = notifications.length;
  const unreadCount = notifications.filter(n => !n.isRead).length;
  const readCount = notifications.filter(n => n.isRead).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Bell className="w-6 h-6 text-orange-500" />
              إدارة الإشعارات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">إشعارات حساب المدير — عدد الإشعارات: {notifications.length}</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                إشعار جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>إرسال إشعار جديد</DialogTitle>
                <DialogDescription>
                  قم بملء البيانات أدناه لإرسال إشعار إلى مستخدم أو جميع المستخدمين
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="notif-audience" className="text-sm font-medium">الجمهور المستلم</Label>
                  <select
                    id="notif-audience"
                    value={formData.audience}
                    onChange={(e) => setFormData({ ...formData, audience: e.target.value as typeof formData.audience })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    <option value="all">جميع المستخدمين</option>
                    <option value="trainees">المتدربون فقط</option>
                    <option value="coaches">المدربون فقط</option>
                    <option value="user">مستخدم محدد…</option>
                  </select>
                </div>
                {formData.audience === 'user' && (
                  <div className="space-y-2">
                    <Label htmlFor="notif-user" className="text-sm font-medium">المستخدم</Label>
                    <select
                      id="notif-user"
                      value={formData.userId}
                      onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                      className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                    >
                      <option value="">اختر مستخدماً…</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>{u.fullName} — {u.email}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="notif-category" className="text-sm font-medium">فئة الإشعار (تحترم إعدادات إشعارات كل مستخدم)</Label>
                  <select
                    id="notif-category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notif-type" className="text-sm font-medium">نوع الإشعار</Label>
                  <select
                    id="notif-type"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as NotifType })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    <option value="INFO">معلومة</option>
                    <option value="SUCCESS">نجاح</option>
                    <option value="WARNING">تنبيه</option>
                    <option value="ERROR">خطأ</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notif-title" className="text-sm font-medium">عنوان الإشعار</Label>
                  <Input
                    id="notif-title"
                    placeholder="أدخل عنوان الإشعار"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notif-message" className="text-sm font-medium">الرسالة</Label>
                  <textarea
                    id="notif-message"
                    placeholder="أدخل نص الإشعار"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground text-sm"
                    rows={4}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddNotification}
                    disabled={sending}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
                  >
                    {sending ? 'جاري الإرسال...' : 'إرسال الإشعار'}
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

        {loadError && <ErrorBanner message="تعذر تحميل الإشعارات من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={() => { setLoading(true); setLoadError(false); setReloadKey((k) => k + 1); }} />}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الإشعارات</p>
            <p className="text-2xl font-black text-foreground">{loading ? '—' : (totalCount)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">غير مقروءة</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{loading ? '—' : (unreadCount)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">مقروءة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{loading ? '—' : (readCount)}</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن إشعار..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 rounded-xl border border-border bg-card text-foreground cursor-pointer"
          >
            <option value="all">جميع الأنواع</option>
            <option value="INFO">معلومة</option>
            <option value="SUCCESS">نجاح</option>
            <option value="WARNING">تنبيه</option>
            <option value="ERROR">خطأ</option>
          </select>
        </div>

        {/* Notifications Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">العنوان</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الرسالة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">النوع</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <TableSkeletonRows cols={6} />
                ) : filteredNotifications.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                      لا توجد إشعارات لعرضها
                    </td>
                  </tr>
                )}
                {filteredNotifications.map((notif) => (
                  <tr key={notif.id} className={`hover:bg-secondary/20 transition-colors ${notif.isRead ? '' : 'bg-orange-500/5'}`}>
                    <td className="px-6 py-4 font-medium text-foreground">{notif.title}</td>
                    <td className="px-6 py-4 text-muted-foreground text-sm max-w-xs truncate">{notif.message}</td>
                    <td className="px-6 py-4">
                      <Badge className={TYPE_META[notif.type].className}>
                        {TYPE_META[notif.type].label}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{notif.createdAt ? formatShortDate(notif.createdAt) : '-'}</td>
                    <td className="px-6 py-4">
                      <Badge
                        className={
                          notif.isRead
                            ? 'bg-green-500/20 text-green-700 dark:text-green-400'
                            : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'
                        }
                      >
                        {notif.isRead ? 'مقروء' : 'غير مقروء'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {!notif.isRead && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleMarkRead(notif)}
                            className="rounded-lg"
                          >
                            <CheckCheck className="w-4 h-4 ml-1" />
                            تحديد كمقروء
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(notif)}
                          className="rounded-lg text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          ملحوظة: البث يحترم إعدادات إشعارات كل مستخدم — من أوقف فئة الإشعار من إعداداته لن يصله، ويظهر في عدد «تم تخطيهم». إشعارات فئة «حملات وعروض» تصل أيضاً بالبريد لمن فعّل بريد الحملات.
        </p>
      </div>
    </AdminLayout>
  );
}
