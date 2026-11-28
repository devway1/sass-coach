'use client';

import { useEffect, useState } from 'react';
import { api, ApiError, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { MessageCircle, Send, Phone, Video, MoreVertical, Search, Paperclip, Plus } from 'lucide-react';

type ConvRow = {
  id: string | number;
  coachName: string;
  coachAvatar?: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
};

type MsgRow = {
  id: string | number;
  sender: 'coach' | 'client';
  content: string;
  timestamp: string;
  avatar?: string;
};

function fmtStamp(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.toISOString().slice(0, 10)} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

function fmtShort(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const fallbackConversations: ConvRow[] = [
  {
    id: 1,
    coachName: 'أحمد محمد',
    coachAvatar: 'https://images.pexels.com/photos/91227/trainer-fitness-coach-athletic-58ee0e5f5e8a.jpg?h=80&w=80&fit=crop',
    lastMessage: 'شكراً على تقدمك هذا الأسبوع!',
    timestamp: '2 ساعة',
    unreadCount: 0,
    isActive: true,
  },
  {
    id: 2,
    coachName: 'فاطمة علي',
    coachAvatar: 'https://images.pexels.com/photos/3326437/pexels-photo-3326437.jpeg?h=80&w=80&fit=crop',
    lastMessage: 'تذكير: أنهِ تمارين الصدر هذا اليوم',
    timestamp: '1 يوم',
    unreadCount: 2,
    isActive: false,
  },
  {
    id: 3,
    coachName: 'محمود سالم',
    coachAvatar: 'https://images.pexels.com/photos/3621519/pexels-photo-3621519.jpeg?h=80&w=80&fit=crop',
    lastMessage: 'رسالتك الأخيرة: كيف الحالة؟',
    timestamp: '3 أيام',
    unreadCount: 0,
    isActive: true,
  },
];

const fallbackMessages: MsgRow[] = [
  {
    id: 1,
    sender: 'coach',
    content: 'مرحباً! كيف تسير حالك هذا الأسبوع؟',
    timestamp: '2026-06-04 08:30',
  },
  {
    id: 2,
    sender: 'client',
    content: 'مرحباً أحمد! الحمد لله، تمارين أمس كانت رائعة وشعرت بضخ ممتاز',
    timestamp: '2026-06-04 08:35',
  },
  {
    id: 3,
    sender: 'coach',
    content: 'رائع! هذا يعني أن وزن التمرين مناسب. تابع نفس الوزن في الجلسة القادمة',
    timestamp: '2026-06-04 08:40',
  },
  {
    id: 4,
    sender: 'coach',
    content: 'وتأكد من أخذ 3 دقائق راحة بين المجموعات',
    timestamp: '2026-06-04 08:41',
  },
  {
    id: 5,
    sender: 'client',
    content: 'حسناً، شكراً على النصيحة!',
    timestamp: '2026-06-04 09:00',
  },
  {
    id: 6,
    sender: 'coach',
    content: 'شكراً على تقدمك هذا الأسبوع!',
    timestamp: '2026-06-04 14:20',
  },
];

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
        {conversation.isActive && (
          <div className="absolute bottom-0 left-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-bold text-foreground">{conversation.coachName}</h4>
          <span className="text-xs text-muted-foreground">{conversation.timestamp}</span>
        </div>
        <p className="text-xs text-muted-foreground truncate">{conversation.lastMessage}</p>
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
          {message.content}
        </div>
        <span className="text-xs text-muted-foreground mt-1">{message.timestamp.split(' ')[1]}</span>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const [convs, setConvs] = useState<ConvRow[]>(fallbackConversations);
  const [msgs, setMsgs] = useState<MsgRow[]>(() =>
    fallbackMessages.map((m) =>
      m.sender === 'coach' ? { ...m, avatar: fallbackConversations[0].coachAvatar } : m
    )
  );
  const [selectedId, setSelectedId] = useState<string | number>(fallbackConversations[0].id);
  const [meId, setMeId] = useState<string | null>(null);
  const [fromApi, setFromApi] = useState(false);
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
      avatar,
    }));

  const loadMessages = async (convId: string | number, myId: string | null, avatar?: string) => {
    const data = await api.get<any>(`/conversations/${convId}/messages`);
    const list = Array.isArray(data) ? data : data?.messages || [];
    setMsgs(mapMessages(list, myId, avatar));
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); return; }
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
            coachName: other?.fullName || c.coach?.fullName || 'المدرب',
            coachAvatar: other?.avatarUrl || undefined,
            lastMessage: c.lastMessage || last?.content || '',
            timestamp: fmtShort(c.lastMessageAt || last?.createdAt),
            unreadCount: c.unreadCount ?? 0,
            isActive: false,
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
      } catch { /* not logged in / API down — demo data stays, labelled */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        },
      ]);
      setNewMessage('');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال الرسالة');
    } finally {
      setSending(false);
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
          <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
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

          {/* Chat Window */}
          {!selectedConversation ? (
            <div className="lg:col-span-2 bg-card border border-dashed border-border rounded-2xl flex items-center justify-center p-8">
              <p className="text-sm text-muted-foreground text-center">
                لا توجد محادثة بعد — ستظهر محادثتك مع مدربك هنا بمجرد تعيين مدرب لحسابك.
              </p>
            </div>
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
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.isActive ? 'نشط الآن' : 'غير متصل'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" className="rounded-lg h-8 w-8 p-0">
                  <Phone className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="rounded-lg h-8 w-8 p-0">
                  <Video className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="rounded-lg h-8 w-8 p-0">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {msgs.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {msgs.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">لا توجد رسائل بعد — ابدأ المحادثة مع مدربك</p>
              )}
            </div>

            {/* Message Input */}
            <div className="border-t border-border p-4 bg-secondary/30">
              <div className="flex items-center gap-3">
                <Button size="sm" variant="ghost" className="rounded-lg h-9 w-9 p-0">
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
          </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
