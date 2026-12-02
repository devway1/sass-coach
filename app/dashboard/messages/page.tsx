'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, ApiError, tokenStore, uploadDocument } from '@/lib/api';
import { toast } from 'sonner';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { MessageCircle, Send, Phone, Video, MoreVertical, Search, Paperclip, Plus, FileText, User, RefreshCw } from 'lucide-react';

type ConvRow = {
  id: string | number;
  coachId?: string;
  coachName: string;
  coachAvatar?: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
  lastSeenAt?: string;
  /** Locked = no active subscription link with this coach (e.g. cancelled).
   *  History stays readable; the composer is disabled. From the API. */
  locked?: boolean;
};

/** «آخر ظهور» label from the partner's lastSeenAt (touched by the API on
 *  authenticated activity, throttled server-side). */
function fmtLastSeen(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 3) return 'متصل الآن';
  if (mins < 60) return `آخر ظهور منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور منذ ${hours} ساعة`;
  return `آخر ظهور ${d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' })}`;
}

type MsgRow = {
  id: string | number;
  sender: 'coach' | 'client';
  content: string;
  timestamp: string;
  time: string;
  avatar?: string;
  type?: string;
  fileUrl?: string;
};

function fmtStamp(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' })} ${d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}`;
}

function fmtShort(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
}

// Time-only form for message bubbles (fmtStamp's date+time must not be split
// by spaces — Arabic dates contain spaces, so split(' ')[1] would return the
// month name instead of the time).
function fmtTime(iso?: string): string {
  return fmtShort(iso);
}

function ConversationItem({ conversation, isSelected, onClick }: any) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all duration-200 border',
        isSelected
          ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-500 ring-1 ring-orange-500/30'
          : 'bg-card border-border hover:bg-secondary/30'
      )}
    >
      <div className="relative">
        <Avatar className="h-12 w-12">
          <AvatarImage src={conversation.coachAvatar} />
          <AvatarFallback>{conversation.coachName.charAt(0)}</AvatarFallback>
        </Avatar>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-bold text-foreground">{conversation.coachName}</h4>
          <span className="text-xs text-muted-foreground">{conversation.timestamp}</span>
        </div>
        <p className="text-xs text-muted-foreground truncate">{conversation.lastMessage}</p>
        {conversation.locked && (
          <span className="inline-block mt-1 text-[10px] font-semibold text-red-600 dark:text-red-400 bg-red-500/[0.12] rounded-md px-1.5 py-0.5">محادثة مقفلة — لا يوجد اشتراك نشط</span>
        )}
      </div>

      {conversation.unreadCount > 0 && (
        <div className="ml-auto flex items-center justify-center h-6 w-6 rounded-full bg-orange-500 text-white text-xs font-bold">
          {conversation.unreadCount}
        </div>
      )}
    </div>
  );
}

function MessageBubble({ message }: any) {
  const isCoach = message.sender === 'coach';

  return (
    <div className={cn('flex gap-3', isCoach ? 'flex-row' : 'flex-row-reverse')}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={isCoach ? message.avatar : undefined} />
        <AvatarFallback>{isCoach ? 'أ' : 'أنت'}</AvatarFallback>
      </Avatar>

      <div className={cn('max-w-xs', isCoach ? 'items-start' : 'items-end flex flex-col')}>
        <div
          className={cn(
            'px-4 py-2 rounded-2xl text-sm',
            isCoach
              ? 'bg-secondary text-secondary-foreground rounded-tl-none'
              : 'bg-orange-500 text-white rounded-tr-none'
          )}
        >
          {message.fileUrl && message.type === 'IMAGE' && (
            <a href={message.fileUrl} target="_blank" rel="noreferrer" className="block mb-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={message.fileUrl} alt={message.content || 'صورة مرفقة'} className="max-w-[220px] w-full rounded-xl object-cover" />
            </a>
          )}
          {message.fileUrl && message.type !== 'IMAGE' && (
            <a
              href={message.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 underline underline-offset-2 mb-1"
            >
              <FileText className="w-4 h-4 shrink-0" />
              فتح المرفق
            </a>
          )}
          {message.content}
        </div>
        <span className="text-xs text-muted-foreground mt-1">{message.time}</span>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const [convs, setConvs] = useState<ConvRow[]>([]);
  const [msgs, setMsgs] = useState<MsgRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | number | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [fromApi, setFromApi] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedConversation = convs.find((c) => c.id === selectedId) || convs[0] || null;

  const mapMessages = (list: any[], myId: string | null, avatar?: string): MsgRow[] =>
    list.map((m: any) => ({
      id: m.id,
      sender: myId && m.senderId === myId ? 'client' : 'coach',
      content: m.content,
      timestamp: fmtStamp(m.createdAt),
      time: fmtTime(m.createdAt),
      avatar,
      type: m.type || 'TEXT',
      fileUrl: m.fileUrl || undefined,
    }));

  const loadMessages = async (convId: string | number, myId: string | null, avatar?: string) => {
    const data = await api.get<any>(`/conversations/${convId}/messages`);
    const list = Array.isArray(data) ? data : data?.messages || [];
    setMsgs(mapMessages(list, myId, avatar));
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); setLoadError(true); return; }
      setLoadError(false);
      try {
        const me = await api.get<any>('/auth/me');
        const myId: string | null = (me?.user || me)?.id ?? null;
        if (cancelled) return;
        setMeId(myId);

        let convsArr: any[] = await api.get<any[]>('/conversations');
        if (!Array.isArray(convsArr)) convsArr = [];
        if (convsArr.length === 0) {
          try {
            const created = await api.post<any>('/conversations', {});
            if (created && created.id) convsArr = [created];
          } catch { /* no coach assigned yet — empty state below */ }
        }
        if (cancelled) return;

        const mapped: ConvRow[] = convsArr.map((c: any) => {
          const other = myId && c.traineeId === myId ? c.coach : c.trainee || c.coach;
          const last = Array.isArray(c.messages) ? c.messages[0] : null;
          return {
            id: c.id,
            coachId: c.coachId || c.coach?.id || undefined,
            coachName: other?.fullName || c.coach?.fullName || 'المدرب',
            coachAvatar: other?.avatarUrl || undefined,
            lastMessage: c.lastMessage || last?.content || '',
            timestamp: fmtShort(c.lastMessageAt || last?.createdAt),
            unreadCount: c.unreadCount ?? 0,
            isActive: false,
            lastSeenAt: other?.lastSeenAt || undefined,
            locked: !!c.locked,
          };
        });
        setConvs(mapped);
        setFromApi(true);
        if (mapped.length > 0) {
          setSelectedId(mapped[0].id);
          const data = await api.get<any>(`/conversations/${mapped[0].id}/messages`);
          const list = Array.isArray(data) ? data : data?.messages || [];
          if (!cancelled) setMsgs(mapMessages(list, myId, mapped[0].coachAvatar));
        } else if (!cancelled) {
          setMsgs([]);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  // Conversation-list refresh (previews, unread counts, lock state and
  // the partner's «آخر ظهور»): every 5 seconds — not latency-critical.
  useEffect(() => {
    if (!fromApi || !meId) return;
    const tick = async () => {
      try {
        const convsArr: any[] = await api.get<any[]>('/conversations');
        if (Array.isArray(convsArr)) {
          setConvs((prev) => convsArr.map((c: any) => {
            const other = meId && c.traineeId === meId ? c.coach : c.trainee || c.coach;
            const last = Array.isArray(c.messages) ? c.messages[0] : null;
            const old = prev.find((p) => p.id === c.id);
            return {
              id: c.id,
              coachId: c.coachId || c.coach?.id || undefined,
              coachName: other?.fullName || c.coach?.fullName || 'المدرب',
              coachAvatar: other?.avatarUrl || undefined,
              lastMessage: c.lastMessage || last?.content || '',
              timestamp: fmtShort(c.lastMessageAt || last?.createdAt),
              unreadCount: old && selectedId === c.id ? 0 : (c.unreadCount ?? 0),
              isActive: false,
              lastSeenAt: other?.lastSeenAt || undefined,
              locked: !!c.locked,
            } as ConvRow;
          }));
        }
      } catch { /* silent — next tick retries */ }
    };
    const iv = setInterval(tick, 5000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromApi, meId, selectedId]);

  // Open-thread refresh: every 2 seconds, so a message from the other
  // side lands well inside the 5-second delivery ceiling (worst case =
  // the 2s poll phase + one round trip). Returning to the tab refreshes
  // immediately instead of waiting for the next tick.
  useEffect(() => {
    if (!fromApi || !meId || !selectedId) return;
    const tick = async () => {
      try {
        const data = await api.get<any>(`/conversations/${selectedId}/messages`);
        const list = Array.isArray(data) ? data : data?.messages || [];
        setMsgs((prev) => {
          const mapped = mapMessages(list, meId, undefined);
          // Keep locally-rendered avatars stable; only replace when changed.
          return JSON.stringify(mapped.map((m) => m.id)) === JSON.stringify(prev.map((m) => m.id)) ? prev : mapped;
        });
      } catch { /* silent — next tick retries */ }
    };
    const iv = setInterval(tick, 2000);
    const onVisible = () => { if (document.visibilityState === 'visible') void tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromApi, meId, selectedId]);

  // Auto-scroll: keep the thread pinned to the newest message. Opening a
  // conversation lands at the bottom instantly; a message I send always
  // scrolls down; an incoming message scrolls only when I'm already near
  // the bottom (reading history up-scroll is never hijacked).
  const threadRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const threadConvRef = useRef<string | number | null>(null);
  const handleThreadScroll = () => {
    const el = threadRef.current;
    if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  };
  useEffect(() => {
    const el = threadRef.current;
    if (!el || msgs.length === 0) return;
    const convChanged = threadConvRef.current !== selectedId;
    threadConvRef.current = selectedId;
    const last = msgs[msgs.length - 1];
    if (convChanged || stickRef.current || last.sender === 'client') {
      el.scrollTo({ top: el.scrollHeight, behavior: convChanged ? 'auto' : 'smooth' });
    }
  }, [msgs, selectedId]);

  const handleSelect = async (conv: ConvRow) => {
    setSelectedId(conv.id);
    if (!fromApi) return;
    try {
      await loadMessages(conv.id, meId, conv.coachAvatar);
      setConvs((prev) => prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c)));
    } catch {
      toast.error('تعذر تحميل رسائل هذه المحادثة');
    }
  };

  const handleSend = async () => {
    const content = newMessage.trim();
    if (!content) return;
    if (!fromApi || !selectedConversation) {
      toast.error('سجّل الدخول أولاً لإرسال رسائل حقيقية');
      return;
    }
    setSending(true);
    try {
      const sent = await api.post<any>(`/conversations/${selectedConversation.id}/messages`, { content });
      setMsgs((prev) => [
        ...prev,
        {
          id: sent?.id ?? Date.now(),
          sender: 'client',
          content: sent?.content || content,
          timestamp: fmtStamp(sent?.createdAt) || fmtStamp(new Date().toISOString()),
          time: fmtTime(sent?.createdAt) || fmtTime(new Date().toISOString()),
        },
      ]);
      setNewMessage('');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال الرسالة');
    } finally {
      setSending(false);
    }
  };

  // Attachments (full-sweep 2026-12-02): the paperclip was decorative — the
  // backend has supported type/fileUrl messages + POST /uploads/document all
  // along. Upload → send a message carrying the file URL.
  const [attaching, setAttaching] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const appendSent = (sent: any, fallback: Partial<MsgRow>) => {
    setMsgs((prev) => [
      ...prev,
      {
        id: sent?.id ?? Date.now(),
        sender: 'client',
        content: sent?.content || fallback.content || '',
        timestamp: fmtStamp(sent?.createdAt) || fmtStamp(new Date().toISOString()),
        time: fmtTime(sent?.createdAt) || fmtTime(new Date().toISOString()),
        type: sent?.type || fallback.type || 'TEXT',
        fileUrl: sent?.fileUrl || fallback.fileUrl,
      },
    ]);
  };

  const handleAttach = async (file: File | null) => {
    if (!file) return;
    if (!fromApi || !selectedConversation) {
      toast.error('سجّل الدخول أولاً لإرسال مرفقات حقيقية');
      return;
    }
    setAttaching(true);
    try {
      const { url } = await uploadDocument(file);
      const type = file.type.startsWith('image/') ? 'IMAGE' : 'FILE';
      const sent = await api.post<any>(`/conversations/${selectedConversation.id}/messages`, {
        content: file.name,
        type,
        fileUrl: url,
      });
      appendSent(sent, { content: file.name, type, fileUrl: url });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال المرفق');
    } finally {
      setAttaching(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Call requests (full-sweep 2026-12-02): the phone/video buttons were
  // decorative and the platform has no calling service — clicking now sends
  // a REAL call-request message into the conversation the coach reads, and
  // the backend's chat lock (unconfirmed subscription) rejects it honestly.
  const handleCallRequest = async (kind: 'voice' | 'video') => {
    if (!fromApi || !selectedConversation) {
      toast.error('سجّل الدخول أولاً لطلب مكالمة');
      return;
    }
    const content = kind === 'voice' ? '📞 طلب مكالمة صوتية' : '📹 طلب مكالمة فيديو';
    try {
      const sent = await api.post<any>(`/conversations/${selectedConversation.id}/messages`, { content });
      appendSent(sent, { content });
      toast.success('تم إرسال طلب المكالمة إلى مدربك');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال طلب المكالمة');
    }
  };

  const visibleConvs = convs.filter((c) => !searchQuery || c.coachName.includes(searchQuery));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-orange-500" />
            الرسائل
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">تواصل مع مدربك</p>
          {loading && <div className="mt-2"><LoadingNote /></div>}
          {loadError && !loading && (
            <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
              <span>تعذر تحميل محادثاتك من الخادم</span>
              <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg" onClick={() => setReloadKey((k) => k + 1)}>
                إعادة المحاولة
              </Button>
            </div>
          )}
        </div>

        {/* Messages Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
          {/* Conversations List */}
          <div className="lg:col-span-1 space-y-4">
            <div className="relative">
              <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="ابحث عن محادثة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-4 pr-10 rounded-xl"
              />
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[500px] pr-2">
              {visibleConvs.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isSelected={selectedConversation?.id === conversation.id}
                  onClick={() => handleSelect(conversation)}
                />
              ))}
              {fromApi && visibleConvs.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">لا توجد محادثات بعد</p>
              )}
            </div>
          </div>

          {/* Chat Window — while loading, show the loading state, never the
              "no conversation yet" empty state for a thread that is still
              being fetched/created. */}
          {!selectedConversation ? (
            loading ? (
              <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex items-center justify-center p-8">
                <LoadingNote />
              </div>
            ) : (
              <div className="lg:col-span-2 bg-card border border-dashed border-border rounded-2xl flex items-center justify-center p-8">
                <p className="text-sm text-muted-foreground text-center">
                  لا توجد محادثة بعد — ستظهر محادثتك مع مدربك هنا بمجرد تعيين مدرب لحسابك.
                </p>
              </div>
            )
          ) : (
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
            {/* Chat Header */}
            <div className="border-b border-border p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedConversation.coachAvatar} />
                  <AvatarFallback>{selectedConversation.coachName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-foreground">{selectedConversation.coachName}</h3>
                  {fmtLastSeen(selectedConversation.lastSeenAt) ? (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${fmtLastSeen(selectedConversation.lastSeenAt) === 'متصل الآن' ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
                      {fmtLastSeen(selectedConversation.lastSeenAt)}
                    </p>
                  ) : selectedConversation.timestamp ? (
                    <p className="text-xs text-muted-foreground">آخر رسالة {selectedConversation.timestamp}</p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" className="rounded-lg h-8 w-8 p-0" aria-label="طلب مكالمة صوتية" title="طلب مكالمة صوتية" disabled={!!selectedConversation.locked} onClick={() => handleCallRequest('voice')}>
                  <Phone className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="rounded-lg h-8 w-8 p-0" aria-label="طلب مكالمة فيديو" title="طلب مكالمة فيديو" disabled={!!selectedConversation.locked} onClick={() => handleCallRequest('video')}>
                  <Video className="w-4 h-4" />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="ghost" className="rounded-lg h-8 w-8 p-0" aria-label="خيارات المحادثة">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-[180px]">
                    {selectedConversation.coachId && (
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/coaches/${selectedConversation.coachId}`} className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          عرض ملف المدرب
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      className="flex items-center gap-2 cursor-pointer"
                      onClick={() => selectedConversation && loadMessages(selectedConversation.id, meId, selectedConversation.coachAvatar).catch(() => toast.error('تعذر تحديث المحادثة'))}
                    >
                      <RefreshCw className="w-4 h-4" />
                      تحديث المحادثة
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Messages */}
            <div ref={threadRef} onScroll={handleThreadScroll} className="flex-1 overflow-y-auto p-4 space-y-4">
              {msgs.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {msgs.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">لا توجد رسائل بعد — ابدأ المحادثة مع مدربك</p>
              )}
            </div>

            {/* Message Input — or the locked banner when this conversation's
                subscription link is inactive (cancelled / not activated):
                history stays readable, sending is disabled here and
                rejected by the API as a backstop. */}
            {selectedConversation.locked ? (
              <div className="border-t border-border p-4 bg-secondary/30">
                <p className="text-sm text-muted-foreground text-center">
                  هذه المحادثة مقفلة — لا يوجد اشتراك نشط مع هذا المدرب حاليًا. يمكنك قراءة الرسائل السابقة فقط.
                </p>
              </div>
            ) : (
            <div className="border-t border-border p-4 bg-secondary/30">
              <div className="flex items-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => handleAttach(e.target.files?.[0] ?? null)}
                />
                <Button size="sm" variant="ghost" className="rounded-lg h-9 w-9 p-0" aria-label="إرفاق ملف أو صورة" title="إرفاق ملف أو صورة" disabled={attaching} onClick={() => fileRef.current?.click()}>
                  <Paperclip className="w-4 h-4" />
                </Button>

                <Input
                  placeholder="اكتب رسالتك..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  className="rounded-xl"
                />

                <Button
                  onClick={handleSend}
                  disabled={sending}
                  size="sm"
                  className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg h-9 w-9 p-0"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
            )}
          </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
