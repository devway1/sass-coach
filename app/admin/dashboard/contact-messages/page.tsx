'use client';

import { Fragment, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/dashboard/api-feedback';
import { TableSkeletonRows } from '@/components/dashboard/skeletons';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { formatShortDate } from '@/lib/utils';
import { Mail, Search, CheckCheck, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

type ContactRow = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export default function AdminContactMessagesPage() {
  const [messages, setMessages] = useState<ContactRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRead, setFilterRead] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/contact');
        const items = data?.items || (Array.isArray(data) ? data : []);
        if (!cancelled) {
          setMessages(items.map((m: any) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            phone: m.phone ?? null,
            subject: m.subject,
            message: m.message,
            isRead: !!m.isRead,
            createdAt: m.createdAt || '',
          })));
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const handleMarkRead = async (msg: ContactRow) => {
    if (msg.isRead) return;
    try {
      await api.patch(`/contact/${msg.id}/read`);
      toast.success('تم تحديد الرسالة كمقروءة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الرسالة');
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: true } : m)));
  };

  const handleDelete = async (msg: ContactRow) => {
    // In-page two-step confirm (no window.confirm — native dialogs are
    // unreliable in some browsers/automation and give no visible feedback).
    if (confirmDeleteId !== msg.id) {
      setConfirmDeleteId(msg.id);
      return;
    }
    setConfirmDeleteId(null);
    setDeletingId(msg.id);
    try {
      await api.delete(`/contact/${msg.id}`);
      toast.success('تم حذف الرسالة');
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      if (expandedId === msg.id) setExpandedId(null);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الرسالة');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredMessages = messages.filter((msg) => {
    const q = searchQuery.trim();
    const matchesSearch = !q
      || msg.name.includes(q)
      || msg.email.includes(q)
      || msg.subject.includes(q)
      || msg.message.includes(q);
    const matchesRead = filterRead === 'all'
      || (filterRead === 'unread' && !msg.isRead)
      || (filterRead === 'read' && msg.isRead);
    return matchesSearch && matchesRead;
  });

  const totalCount = messages.length;
  const unreadCount = messages.filter((m) => !m.isRead).length;
  const readCount = messages.filter((m) => m.isRead).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Mail className="w-6 h-6 text-orange-500" />
              رسائل التواصل
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">رسائل نموذج «تواصل معنا» من زوار الموقع — عدد الرسائل: {messages.length}</p>
          </div>
        </div>

        {loadError && <ErrorBanner message="تعذر تحميل رسائل التواصل من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={() => { setLoading(true); setLoadError(false); setReloadKey((k) => k + 1); }} />}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الرسائل</p>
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
              placeholder="ابحث بالاسم أو البريد أو الموضوع أو نص الرسالة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
              aria-label="ابحث في رسائل التواصل"
            />
          </div>
          <select
            value={filterRead}
            onChange={(e) => setFilterRead(e.target.value)}
            className="px-4 py-2 rounded-xl border border-border bg-card text-foreground cursor-pointer"
            aria-label="تصفية حسب حالة القراءة"
          >
            <option value="all">جميع الرسائل</option>
            <option value="unread">غير مقروءة</option>
            <option value="read">مقروءة</option>
          </select>
        </div>

        {/* Messages Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الاسم</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">البريد الإلكتروني</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الموضوع</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الرسالة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <TableSkeletonRows cols={7} />
                ) : filteredMessages.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                      لا توجد رسائل تواصل لعرضها
                    </td>
                  </tr>
                )}
                {filteredMessages.map((msg) => (
                  <Fragment key={msg.id}>
                    <tr className={`hover:bg-secondary/20 transition-colors ${msg.isRead ? '' : 'bg-orange-500/5'}`}>
                      <td className="px-6 py-4 font-medium text-foreground">{msg.name}</td>
                      <td className="px-6 py-4 text-muted-foreground" dir="ltr">{msg.email}</td>
                      <td className="px-6 py-4 font-medium text-foreground">{msg.subject}</td>
                      <td className="px-6 py-4 text-muted-foreground text-sm">
                        <div className="max-w-[220px]">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expandedId === msg.id ? null : msg.id)}
                            className="flex w-full min-w-0 items-center gap-1 text-right hover:text-foreground"
                            aria-label={expandedId === msg.id ? 'طي الرسالة' : 'عرض الرسالة كاملة'}
                          >
                            <span className="min-w-0 flex-1 truncate">{msg.message}</span>
                            {expandedId === msg.id ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">{msg.createdAt ? formatShortDate(msg.createdAt) : '-'}</td>
                      <td className="px-6 py-4">
                        <Badge
                          className={
                            msg.isRead
                              ? 'bg-green-500/20 text-green-700 dark:text-green-400'
                              : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'
                          }
                        >
                          {msg.isRead ? 'مقروءة' : 'غير مقروءة'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {!msg.isRead && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleMarkRead(msg)}
                              className="rounded-lg"
                              aria-label={`تحديد رسالة ${msg.name} كمقروءة`}
                            >
                              <CheckCheck className="w-4 h-4 ml-1" />
                              تحديد كمقروءة
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(msg)}
                            disabled={deletingId === msg.id}
                            className={`rounded-lg ${confirmDeleteId === msg.id ? 'text-white bg-red-600 hover:bg-red-700 border-red-600' : 'text-destructive hover:bg-destructive/10'}`}
                            aria-label={confirmDeleteId === msg.id ? `تأكيد حذف رسالة ${msg.name}` : `حذف رسالة ${msg.name}`}
                          >
                            <Trash2 className="w-4 h-4 ml-1" />
                            {confirmDeleteId === msg.id ? 'تأكيد الحذف؟' : 'حذف'}
                          </Button>
                          {confirmDeleteId === msg.id && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg"
                              aria-label="إلغاء حذف الرسالة"
                            >
                              إلغاء
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedId === msg.id && (
                      <tr className="bg-secondary/20">
                        <td colSpan={7} className="px-6 py-4">
                          <p className="text-sm text-foreground whitespace-pre-wrap">{msg.message}</p>
                          {msg.phone && (
                            <p className="text-sm text-muted-foreground mt-2">الهاتف: <span dir="ltr">{msg.phone}</span></p>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
