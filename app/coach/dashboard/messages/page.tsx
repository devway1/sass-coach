'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, uploadDocument } from '@/lib/api';
import { toast } from 'sonner';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { MessageCircle, Search, Send, AlertCircle, Paperclip, FileText } from 'lucide-react';

type ConvRow = {
  id: string;
  clientName: string;
  clientAvatar: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  lastSeenAt?: string;
  /** Locked = no active subscription link with this trainee (e.g. the
   *  subscription was cancelled). History readable; composer disabled. */
  locked?: boolean;
};

/** «آخر ظهور» label from the trainee's lastSeenAt. */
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
  id: string;
  sender: 'client' | 'coach';
  content: string;
  timestamp: string;
  type?: string;
  fileUrl?: string;
};

function fmtTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso).slice(11, 16);
  return d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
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
      <Avatar className="h-12 w-12">
        <AvatarImage src={conversation.clientAvatar || undefined} />
        <AvatarFallback>{conversation.clientName.charAt(0)}</AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-bold text-foreground">{conversation.clientName}</h4>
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
  const isClient = message.sender === 'client';

  return (
    <div className={cn('flex gap-3', isClient ? 'flex-row' : 'flex-row-reverse')}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback>{isClient ? 'ع' : 'أ'}</AvatarFallback>
      </Avatar>

      <div className={cn('max-w-xs', isClient ? 'items-start' : 'items-end flex flex-col')}>
        <div
          className={cn(
            'px-4 py-2 rounded-2xl text-sm',
            isClient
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
        <span className="text-xs text-muted-foreground mt-1">{message.timestamp}</span>
      </div>
    </div>
  );
}

export default function CoachMessagesPage() {
  const [conversations, setConversations] = useState<ConvRow[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConvRow | null>(null);
  const [chatMessages, setChatMessages] = useState<MsgRow[]>([]);
  const [myId, setMyId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const mapMessage = (m: any, me: string): MsgRow => ({
    id: m.id,
    sender: m.senderId === me ? 'coach' : 'client',
    content: m.content,
    timestamp: fmtTime(m.createdAt),
    type: m.type || 'TEXT',
    fileUrl: m.fileUrl || undefined,
  });

  const loadMessages = async (convId: string, me: string) => {
    try {
      const data = await api.get<any>(`/conversations/${convId}/messages`);
      const items = Array.isArray(data) ? data : data?.messages || [];
      setChatMessages(items.map((m: any) => mapMessage(m, me)));
      // Opening a conversation marks its messages read server-side.
      setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)));
    } catch {
      setChatMessages([]);
      toast.error('تعذر تحميل رسائل هذه المحادثة');
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await api.get<any>('/auth/me');
        const meId = me?.user?.id || me?.id || '';
        if (!cancelled) setMyId(meId);
        const data = await api.get<any>('/conversations');
        const items = Array.isArray(data) ? data : data?.items || [];
        if (cancelled) return;
        const mapped: ConvRow[] = items.map((c: any) => ({
          id: c.id,
          clientName: c.trainee?.fullName || 'متدرب',
          clientAvatar: c.trainee?.avatarUrl || '',
          lastMessage: c.messages?.[0]?.content || '',
          timestamp: fmtTime(c.lastMessageAt || c.messages?.[0]?.createdAt),
          unreadCount: c.unreadCount || 0,
          lastSeenAt: c.trainee?.lastSeenAt || undefined,
          locked: !!c.locked,
        }));
        setConversations(mapped);
        if (mapped.length > 0) {
          setSelectedConversation(mapped[0]);
          await loadMessages(mapped[0].id, meId);
        }
      } catch {
        if (!cancelled) setError('تعذر تحميل المحادثات من الخادم. تحقق من الاتصال وحاول مرة أخرى.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Conversation-list refresh (previews, unread counts, lock state and
  // the trainee's «آخر ظهور»): every 5 seconds — not latency-critical.
  useEffect(() => {
    if (!myId) return;
    const tick = async () => {
      try {
        const data = await api.get<any>('/conversations');
        const items = Array.isArray(data) ? data : data?.items || [];
        setConversations((prev) => items.map((c: any) => {
          const old = prev.find((p) => p.id === c.id);
          return {
            id: c.id,
            clientName: c.trainee?.fullName || 'متدرب',
            clientAvatar: c.trainee?.avatarUrl || '',
            lastMessage: c.messages?.[0]?.content || old?.lastMessage || '',
            timestamp: fmtTime(c.lastMessageAt || c.messages?.[0]?.createdAt),
            unreadCount: selectedConversation?.id === c.id ? 0 : (c.unreadCount || 0),
            lastSeenAt: c.trainee?.lastSeenAt || undefined,
            locked: !!c.locked,
          } as ConvRow;
        }));
        setSelectedConversation((prev) => {
          if (!prev) return prev;
          const fresh = items.find((c: any) => c.id === prev.id);
          return fresh ? { ...prev, lastSeenAt: fresh.trainee?.lastSeenAt || undefined, locked: !!fresh.locked } : prev;
        });
      } catch { /* silent — next tick retries */ }
    };
    const iv = setInterval(tick, 5000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId, selectedConversation?.id]);

  // Open-thread refresh: every 2 seconds, so a message from the trainee
  // lands well inside the 5-second delivery ceiling (worst case = the
  // 2s poll phase + one round trip). Returning to the tab refreshes
  // immediately instead of waiting for the next tick.
  useEffect(() => {
    const convId = selectedConversation?.id;
    if (!myId || !convId) return;
    const tick = async () => {
      try {
        const data2 = await api.get<any>(`/conversations/${convId}/messages`);
        const list = Array.isArray(data2) ? data2 : data2?.messages || [];
        setChatMessages((prev) => {
          const mapped = list.map((m: any) => mapMessage(m, myId));
          return JSON.stringify(mapped.map((m: MsgRow) => m.id)) === JSON.stringify(prev.map((m: MsgRow) => m.id)) ? prev : mapped;
        });
      } catch { /* silent — next tick retries */ }
    };
    const iv = setInterval(tick, 2000);
    const onVisible = () => { if (document.visibilityState === 'visible') void tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId, selectedConversation?.id]);

  // Auto-scroll: keep the thread pinned to the newest message. Opening a
  // conversation lands at the bottom instantly; a message I send always
  // scrolls down; an incoming message scrolls only when I'm already near
  // the bottom (reading history up-scroll is never hijacked).
  const threadRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const threadConvRef = useRef<string | null>(null);
  const handleThreadScroll = () => {
    const el = threadRef.current;
    if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  };
  useEffect(() => {
    const el = threadRef.current;
    const convId = selectedConversation?.id || null;
    if (!el || chatMessages.length === 0) return;
    const convChanged = threadConvRef.current !== convId;
    threadConvRef.current = convId;
    const last = chatMessages[chatMessages.length - 1];
    if (convChanged || stickRef.current || last.sender === 'coach') {
      el.scrollTo({ top: el.scrollHeight, behavior: convChanged ? 'auto' : 'smooth' });
    }
  }, [chatMessages, selectedConversation?.id]);

  const handleSelect = (conv: ConvRow) => {
    setSelectedConversation(conv);
    setChatMessages([]);
    loadMessages(conv.id, myId);
  };

  const handleSend = async () => {
    const content = newMessage.trim();
    if (!content || !selectedConversation) return;
    try {
      const sent = await api.post<any>(`/conversations/${selectedConversation.id}/messages`, { content });
      setChatMessages((prev) => [...prev, mapMessage(sent, myId)]);
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedConversation.id ? { ...c, lastMessage: content, timestamp: fmtTime(new Date().toISOString()) } : c))
      );
      setNewMessage('');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال الرسالة');
    }
  };

  // Attachments (full-sweep 2026-12-02): the coach chat had no attach UI at
  // all while the backend supports type/fileUrl messages + /uploads/document
  // — same wiring as the trainee chat.
  const [attaching, setAttaching] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleAttach = async (file: File | null) => {
    if (!file || !selectedConversation) return;
    setAttaching(true);
    try {
      const { url } = await uploadDocument(file);
      const type = file.type.startsWith('image/') ? 'IMAGE' : 'FILE';
      const sent = await api.post<any>(`/conversations/${selectedConversation.id}/messages`, {
        content: file.name,
        type,
        fileUrl: url,
      });
      setChatMessages((prev) => [...prev, mapMessage(sent, myId)]);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال المرفق');
    } finally {
      setAttaching(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const filteredConversations = conversations.filter((c) => c.clientName.includes(searchQuery));

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-orange-500" />
            الرسائل
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">التواصل مع عملائك</p>
          <div className="mt-2">{loading && <LoadingNote />}</div>
        </div>

        {error && (
          <div className="flex items-center gap-3 p-4 rounded-2xl border border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/10">
            <p className="text-sm text-red-700 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </p>
          </div>
        )}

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
              {filteredConversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isSelected={selectedConversation?.id === conversation.id}
                  onClick={() => handleSelect(conversation)}
                />
              ))}
              {!loading && filteredConversations.length === 0 && !error && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  {conversations.length === 0 ? 'لا توجد محادثات بعد' : 'لا توجد نتائج مطابقة للبحث'}
                </p>
              )}
            </div>
          </div>

          {/* Chat Window */}
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="border-b border-border p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={selectedConversation.clientAvatar || undefined} />
                      <AvatarFallback>{selectedConversation.clientName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-bold text-foreground">{selectedConversation.clientName}</h3>
                      {fmtLastSeen(selectedConversation.lastSeenAt) && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${fmtLastSeen(selectedConversation.lastSeenAt) === 'متصل الآن' ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
                          {fmtLastSeen(selectedConversation.lastSeenAt)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div ref={threadRef} onScroll={handleThreadScroll} className="flex-1 overflow-y-auto p-4 space-y-4">
                  {chatMessages.map((message) => (
                    <MessageBubble key={message.id} message={message} />
                  ))}
                  {chatMessages.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">لا توجد رسائل في هذه المحادثة بعد</p>
                  )}
                </div>

                {/* Message Input — or the locked banner when the trainee's
                    subscription link is inactive (cancelled): history stays
                    readable, sending is disabled here and rejected by the
                    API as a backstop. */}
                {selectedConversation.locked ? (
                  <div className="border-t border-border p-4 bg-secondary/30">
                    <p className="text-sm text-muted-foreground text-center">
                      هذه المحادثة مقفلة — لا يوجد اشتراك نشط مع هذا المتدرب حاليًا. يمكنك قراءة الرسائل السابقة فقط.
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
                    <Button size="sm" variant="ghost" className="rounded-lg h-9 w-9 p-0 shrink-0" aria-label="إرفاق ملف أو صورة" title="إرفاق ملف أو صورة" disabled={attaching} onClick={() => fileRef.current?.click()}>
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
                      size="sm"
                      className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg h-9 w-9 p-0"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8">
                <p className="text-sm text-muted-foreground">
                  {loading ? 'جاري تحميل المحادثات...' : 'اختر محادثة من القائمة لعرض الرسائل'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </CoachLayout>
  );
}
