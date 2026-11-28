'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Bell, Search, Plus, CheckCheck, Info } from 'lucide-react';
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

const fallbackNotifications: NotifRow[] = [
  { id: 1, title: 'ترقية الباقة', message: 'لقد تمت ترقيتك إلى الباقة الاحترافية', type: 'SUCCESS', isRead: true, createdAt: '2026-06-04' },
  { id: 2, title: 'تذكير التدريب', message: 'حان الوقت للقيام بتمرينك اليومي', type: 'INFO', isRead: false, createdAt: '2026-06-03' },
  { id: 3, title: 'رسالة جديدة من مدربك', message: 'لديك رسالة جديدة من مدربك الشخصي', type: 'INFO', isRead: false, createdAt: '2026-06-02' },
  { id: 4, title: 'تحديث جديد', message: 'تحديث جديد متاح لتطبيقنا', type: 'WARNING', isRead: true, createdAt: '2026-06-01' },
];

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
  const [notifications, setNotifications] = useState<NotifRow[]>(fallbackNotifications);
  const [fromApi, setFromApi] = useState(false);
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
    recipient: 'all',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/notifications');
        const items = data?.items || (Array.isArray(data) ? data : []);
        if (!cancelled && items.length > 0) {
          setNotifications(items.map((n: any) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: normalizeType(n.type),
            isRead: !!n.isRead,
            createdAt: (n.createdAt || '').slice(0, 10),
          })));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ } finally {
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
  }, []);

  const handleMarkRead = async (notif: NotifRow) => {
    if (notif.isRead) return;
    if (fromApi) {
      try {
        await api.patch(`/notifications/${notif.id}/read`);
        toast.success('تم تحديد الإشعار كمقروء');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الإشعار');
        return;
      }
    }
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
  };

  const handleAddNotification = async () => {
    if (!formData.title.trim() || !formData.message.trim()) {
      toast.error('يرجى إدخال عنوان الإشعار والرسالة');
      return;
    }
    if (!fromApi) {
      // Demo mode: no server — just reflect locally, honestly labelled as demo data.
      setNotifications((prev) => [{
        id: Date.now(),
        title: formData.title,
        message: formData.message,
        type: formData.type,
        isRead: false,
        createdAt: new Date().toISOString().slice(0, 10),
      }, ...prev]);
      toast.success('تمت إضافة الإشعار (وضع تجريبي)');
      setFormData({ title: '', message: '', type: 'INFO', recipient: 'all' });
      setIsDialogOpen(false);
      return;
    }

    const recipients = formData.recipient === 'all'
      ? users
      : users.filter((u) => u.id === formData.recipient);
    if (recipients.length === 0) {
      toast.error('لا يوجد مستخدمون متاحون للإرسال — تعذر تحميل قائمة المستخدمين');
      return;
    }
    setSending(true);
    let sent = 0;
    let failed = 0;
    for (const user of recipients) {
      try {
        await api.post('/notifications', {
          userId: user.id,
          title: formData.title,
          message: formData.message,
          type: formData.type,
        });
        sent++;
      } catch {
        failed++;
      }
    }
    setSending(false);
    if (sent > 0) {
      toast.success(`تم إرسال الإشعار إلى ${sent} مستخدم`);
      setFormData({ title: '', message: '', type: 'INFO', recipient: 'all' });
      setIsDialogOpen(false);
    }
    if (failed > 0) {
      toast.error(`تعذر إرسال الإشعار إلى ${failed} مستخدم`);
    }
    if (sent === 0 && failed === 0) {
      toast.error('لم يتم إرسال أي إشعار');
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
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Bell className="w-6 h-6 text-orange-500" />
              إدارة الإشعارات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">إشعارات حساب المدير — عدد الإشعارات: {notifications.length}</p>
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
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
                  <Label htmlFor="notif-recipient" className="text-sm font-medium">المستلم</Label>
                  <select
                    id="notif-recipient"
                    value={formData.recipient}
                    onChange={(e) => setFormData({ ...formData, recipient: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    <option value="all">جميع المستخدمين ({users.length})</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.fullName} — {u.email}</option>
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
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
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

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الإشعارات</p>
            <p className="text-2xl font-black text-foreground">{totalCount}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">غير مقروءة</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{unreadCount}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">مقروءة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{readCount}</p>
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
                {filteredNotifications.map((notif) => (
                  <tr key={notif.id} className={`hover:bg-secondary/20 transition-colors ${notif.isRead ? '' : 'bg-orange-500/5'}`}>
                    <td className="px-6 py-4 font-medium text-foreground">{notif.title}</td>
                    <td className="px-6 py-4 text-muted-foreground text-sm max-w-xs truncate">{notif.message}</td>
                    <td className="px-6 py-4">
                      <Badge className={TYPE_META[notif.type].className}>
                        {TYPE_META[notif.type].label}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{notif.createdAt || '-'}</td>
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          ملحوظة: حذف الإشعارات غير متاح حالياً من خلال واجهة برمجة التطبيقات — يمكنك تحديد الإشعارات كمقروءة فقط.
        </p>
      </div>
    </AdminLayout>
  );
}
