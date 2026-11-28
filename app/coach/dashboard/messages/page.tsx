'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { MessageCircle, Search, Send, Paperclip } from 'lucide-react';

type ConvRow = {
  id: string | number;
  clientName: string;
  clientAvatar: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
};

type MsgRow = {
  id: string | number;
  sender: 'client' | 'coach';
  content: string;
  timestamp: string;
};

const fallbackConversations: ConvRow[] = [
  {
    id: 1,
    clientName: 'أحمد محمد',
    clientAvatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?h=80&w=80&fit=crop',
    lastMessage: 'شكراً على النصائح!',
    timestamp: '2 ساعة',
    unreadCount: 0,
    isActive: true,
  },
  {
    id: 2,
    clientName: 'سارة خالد',
    clientAvatar: 'https://images.pexels.com/photos/3326437/pexels-photo-3326437.jpeg?h=80&w=80&fit=crop',
    lastMessage: 'هل يمكنك مراجعة خطتي؟',
    timestamp: '4 ساعات',
    unreadCount: 2,
    isActive: true,
  },
  {
    id: 3,
    clientName: 'محمود سالم',
    clientAvatar: 'https://images.pexels.com/photos/3621519/pexels-photo-3621519.jpeg?h=80&w=80&fit=crop',
    lastMessage: 'لدي سؤال عن التدريب',
    timestamp: '1 يوم',
    unreadCount: 1,
    isActive: false,
  },
];

const fallbackMessages: MsgRow[] = [
  {
    id: 1,
    sender: 'client',
    content: 'السلام عليكم! كيفك؟',
    timestamp: '09:15',
  },
  {
    id: 2,
    sender: 'coach',
    content: 'وعليكم السلام! بخير، كيف تسير مع التدريب؟',
    timestamp: '09:20',
  },
  {
    id: 3,
    sender: 'client',
    content: 'الحمد لله، التقدم رائع جداً',
    timestamp: '09:25',
  },
  {
    id: 4,
    sender: 'coach',
    content: 'ممتاز! استمر في هذا الأداء',
    timestamp: '09:30',
  },
];

function fmtTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso).slice(11, 16);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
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
          <AvatarImage src={conversation.clientAvatar} />
          <AvatarFallback>{conversation.clientName.charAt(0)}</AvatarFallback>
        </Avatar>
        {conversation.isActive && (
          <div className="absolute bottom-0 left-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-bold text-foreground">{conversation.clientName}</h4>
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
          {message.content}
        </div>
        <span className="text-xs text-muted-foreground mt-1">{message.timestamp}</span>
      </div>
    </div>
  );
}

export default function CoachMessagesPage() {
  const [conversations, setConversations] = useState<ConvRow[]>(fallbackConversations);
  const [selectedConversation, setSelectedConversation] = useState<ConvRow>(fallbackConversations[0]);
  const [chatMessages, setChatMessages] = useState<MsgRow[]>(fallbackMessages);
  const [myId, setMyId] = useState<string>('');
  const [fromApi, setFromApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const mapMessage = (m: any, me: string): MsgRow => ({
    id: m.id,
    sender: m.senderId === me ? 'coach' : 'client',
    content: m.content,
    timestamp: fmtTime(m.createdAt),
  });

  const loadMessages = async (convId: string | number, me: string) => {
    try {
      const data = await api.get<any>(`/conversations/${convId}/messages`);
      const items = Array.isArray(data) ? data : data?.items || data?.messages || [];
      setChatMessages(items.map((m: any) => mapMessage(m, me)));
    } catch { /* keep current messages */ }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await api.get<any>('/auth/me');
        const meId = me?.id || '';
        if (!cancelled) setMyId(meId);
        const data = await api.get<any>('/conversations');
        const items = Array.isArray(data) ? data : data?.items || [];
        if (!cancelled && items.length > 0) {
          const mapped: ConvRow[] = items.map((c: any) => ({
            id: c.id,
            clientName: c.trainee?.fullName || 'متدرب',
            clientAvatar: c.trainee?.avatarUrl || '',
            lastMessage: c.messages?.[0]?.content || '',
            timestamp: fmtTime(c.lastMessageAt || c.messages?.[0]?.createdAt),
            unreadCount: c.unreadCount || 0,
            isActive: false,
          }));
          setConversations(mapped);
          setSelectedConversation(mapped[0]);
          setFromApi(true);
          await loadMessages(mapped[0].id, meId);
        }
      } catch { /* fallback demo data stays */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = (conv: ConvRow) => {
    setSelectedConversation(conv);
    if (fromApi) {
      setChatMessages([]);
      loadMessages(conv.id, myId);
    } else {
      setChatMessages(fallbackMessages);
    }
  };

  const handleSend = async () => {
    const content = newMessage.trim();
    if (!content) return;
    if (fromApi) {
      try {
        const sent = await api.post<any>(`/conversations/${selectedConversation.id}/messages`, { content });
        setChatMessages((prev) => [...prev, mapMessage(sent, myId)]);
        setNewMessage('');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال الرسالة');
      }
      return;
    }
    setChatMessages((prev) => [...prev, {
      id: Date.now(),
      sender: 'coach',
      content,
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    }]);
    setNewMessage('');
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
              {filteredConversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isSelected={selectedConversation.id === conversation.id}
                  onClick={() => handleSelect(conversation)}
                />
              ))}
            </div>
          </div>

          {/* Chat Window */}
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
            {/* Chat Header */}
            <div className="border-b border-border p-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedConversation.clientAvatar} />
                  <AvatarFallback>{selectedConversation.clientName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-foreground">{selectedConversation.clientName}</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.isActive ? 'نشط الآن' : 'غير متصل'}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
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
                  size="sm"
                  className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg h-9 w-9 p-0"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CoachLayout>
  );
}
