'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Bell, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface NotifItem {
  id: string;
  title: string;
  message: string;
  type: string;
  category?: string;
  actionUrl?: string | null;
  isRead: boolean;
  createdAt: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `قبل ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `قبل ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `قبل ${days} يوم`;
  return new Date(iso).toLocaleDateString('ar-EG');
}

const TYPE_DOT: Record<string, string> = {
  SUCCESS: 'bg-green-500',
  WARNING: 'bg-amber-500',
  ERROR: 'bg-red-500',
  INFO: 'bg-orange-500',
};

/**
 * Real notifications bell: per-user feed from GET /notifications/mine with an
 * unread badge, mark-read on open/click, mark-all-read, and a 30s refresh.
 * Used by all three dashboard shells (trainee / coach / admin).
 */
export function NotificationsBell() {
  const router = useRouter();
  const [items, setItems] = useState<NotifItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get<any>('/notifications/mine');
      const list: NotifItem[] = Array.isArray(data) ? data : data?.items || [];
      setItems(list.slice(0, 20));
      setUnread(typeof data?.unread === 'number' ? data.unread : list.filter((n) => !n.isRead).length);
    } catch { /* bell stays quiet offline */ }
  }, []);

  useEffect(() => {
    load();
    timer.current = setInterval(load, 30000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [load]);

  const markRead = async (n: NotifItem) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      try { await api.patch(`/notifications/${n.id}/read`, {}); } catch { /* ignore */ }
    }
    if (n.actionUrl) {
      setOpen(false);
      router.push(n.actionUrl);
    }
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    try { await api.post('/notifications/read-all', {}); } catch { /* ignore */ }
  };

  return (
    <DropdownMenu open={open} onOpenChange={(o) => { setOpen(o); if (o) load(); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="الإشعارات" className="relative rounded-xl">
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -left-0.5 min-w-5 h-5 px-1 bg-orange-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-w-[90vw] p-0 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <p className="font-bold text-sm text-foreground">الإشعارات</p>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs text-orange-500 hover:text-orange-600 font-semibold flex items-center gap-1">
              <CheckCheck className="w-3.5 h-3.5" />
              تحديد الكل كمقروء
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">لا توجد إشعارات بعد</p>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                onClick={() => markRead(n)}
                className={cn(
                  'w-full text-right px-4 py-3 border-b border-border/50 last:border-0 hover:bg-secondary/50 transition-colors flex gap-3',
                  !n.isRead && 'bg-orange-500/5'
                )}
              >
                <span className={cn('w-2 h-2 rounded-full mt-2 shrink-0', TYPE_DOT[n.type] || TYPE_DOT.INFO)} />
                <span className="flex-1 min-w-0">
                  <span className={cn('block text-sm text-foreground truncate', !n.isRead && 'font-bold')}>{n.title}</span>
                  <span className="block text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</span>
                  <span className="block text-[11px] text-muted-foreground/70 mt-1">{timeAgo(n.createdAt)}</span>
                </span>
              </button>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
