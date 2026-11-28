'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Send, Sparkles, Lightbulb, Target, TrendingUp, Clock, Plus, ThumbsUp, ThumbsDown, Copy } from 'lucide-react';

const quickActions = [
  {
    icon: '💪',
    label: 'نصائح التدريب',
    description: 'احصل على نصائح شخصية لتحسين أدائك',
    prompt: 'ما هي أفضل نصائح لتحسين أدائي في التدريب؟',
  },
  {
    icon: '🍎',
    label: 'خطة التغذية',
    description: 'استشارة حول نظامك الغذائي',
    prompt: 'هل خطة التغذية الحالية مناسبة لأهدافي؟',
  },
  {
    icon: '📊',
    label: 'تحليل التقدم',
    description: 'فهم تقدمك والخطوات التالية',
    prompt: 'حلل تقدمي وقدم توصيات للخطوة التالية',
  },
  {
    icon: '⚡',
    label: 'التعافي والراحة',
    description: 'نصائح للتعافي والراحة المثالية',
    prompt: 'كيف يمكنني تحسين فترة التعافي بين الجلسات؟',
  },
];

const chatHistory: Message[] = [
  {
    id: 1,
    type: 'user',
    content: 'مرحباً! أنا أشعر بالتعب قليلاً هذه الأيام. هل هناك نصائح للتعافي السريع؟',
    timestamp: '09:15',
  },
  {
    id: 2,
    type: 'ai',
    content:
      'مرحباً! التعب بعد التدريب أمر طبيعي تماماً. إليك بعض النصائح الفعالة:\n\n1. **النوم الكافي**: حاول النوم 7-9 ساعات يومياً\n2. **الترطيب**: اشرب الكثير من الماء (2-3 لتر يومياً)\n3. **التمدد والاسترخاء**: خذ وقتاً للتمدد بعد التمرين\n4. **التغذية المتوازنة**: تأكد من تناول البروتين والكربوهيدرات\n5. **أيام الراحة**: لا تخجل من أخذ يوم راحة أسبوعياً',
    timestamp: '09:17',
  },
  {
    id: 3,
    type: 'user',
    content: 'شكراً على النصائح! كم الوقت الذي تستغرقه عادة للتعافي الكامل؟',
    timestamp: '09:20',
  },
  {
    id: 4,
    type: 'ai',
    content:
      'وقت التعافي يختلف من شخص لآخر، لكن بشكل عام:\n\n- **التعافي الفوري** (24-48 ساعة): الأرق والتعب\n- **التعافي العميق** (48-72 ساعة): التعافي الكامل للعضلات\n- **التكيف** (أسبوع واحد): تحسن الأداء الرياضية\n\nفي حالتك، مع تدريبك الحالي، أتوقع أن تشعر بالتحسن الملحوظ في 3-4 أيام.',
    timestamp: '09:22',
  },
];

const suggestions = [
  {
    id: 1,
    icon: '🎯',
    title: 'تحسين تركيزك على الأهداف',
    description: 'بناءً على تقدمك، يمكنك زيادة الوزن بمقدار 5 كيلو في تمارينك الرئيسية',
  },
  {
    id: 2,
    icon: '⏰',
    title: 'تعديل أوقات الوجبات',
    description: 'تناول وجبة خفيفة قبل 30 دقيقة من التمرين لتحسين الأداء',
  },
  {
    id: 3,
    icon: '💧',
    title: 'زيادة الترطيب',
    description: 'شرب الماء بانتظام طوال اليوم يحسن الأداء ويسرع التعافي',
  },
];

interface Message {
  id: number;
  type: 'user' | 'ai';
  content: string;
  timestamp: string;
  helpful?: boolean;
}

function MessageBubble({ message, onFeedback }: { message: Message; onFeedback?: (helpful: boolean) => void }) {
  const isUser = message.type === 'user';
  const [showActions, setShowActions] = useState(false);

  return (
    <div className={cn('flex gap-3 animate-fade-in-up', isUser ? 'flex-row-reverse' : 'flex-row')}>
      <Avatar className="h-8 w-8 shrink-0 mt-1">
        <AvatarImage src={isUser ? 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=80' : undefined} />
        <AvatarFallback>{isUser ? 'أنت' : 'ذ'}</AvatarFallback>
      </Avatar>

      <div className={cn('max-w-md', isUser ? 'items-end' : 'items-start flex flex-col')}>
        <div
          className={cn(
            'px-4 py-3 rounded-2xl text-sm leading-relaxed',
            isUser
              ? 'bg-orange-500 text-white rounded-tr-none'
              : 'bg-secondary text-foreground rounded-tl-none'
          )}
          onMouseEnter={() => !isUser && setShowActions(true)}
          onMouseLeave={() => !isUser && setShowActions(false)}
        >
          {message.content}
        </div>

        {!isUser && showActions && (
          <div className="flex items-center gap-2 mt-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 rounded-lg"
              onClick={() => onFeedback?.(true)}
            >
              <ThumbsUp className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 rounded-lg"
              onClick={() => onFeedback?.(false)}
            >
              <ThumbsDown className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 rounded-lg"
              onClick={() => navigator.clipboard.writeText(message.content)}
            >
              <Copy className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            </Button>
          </div>
        )}

        <span className="text-xs text-muted-foreground mt-1">{message.timestamp}</span>
      </div>
    </div>
  );
}

export default function AICoachPage() {
  const [messages, setMessages] = useState<Message[]>(chatHistory);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    const userMessage: Message = {
      id: messages.length + 1,
      type: 'user',
      content: newMessage,
      timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setNewMessage('');
    setIsLoading(true);

    // Simulate AI response delay
    setTimeout(() => {
      const aiMessage: Message = {
        id: messages.length + 2,
        type: 'ai',
        content:
          'شكراً على السؤال! هذه نقطة مهمة جداً. بناءً على بيانات ملفك الشخصي وتقدمك الحالي، إليك إجابة مفصلة:\n\nيعتمد ذلك على عدة عوامل منها مستوى تدريبك الحالي والأهداف المراد تحقيقها. أنصحك بمتابعة التقدم وتعديل الخطة حسب النتائج.',
        timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMessage]);
      setIsLoading(false);
    }, 1500);
  };

  const handleQuickAction = (prompt: string) => {
    setNewMessage(prompt);
  };

  const handleFeedback = (messageId: number, helpful: boolean) => {
    console.log(`Message ${messageId} marked as ${helpful ? 'helpful' : 'not helpful'}`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-orange-500" />
            المساعد الذكي
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">احصل على نصائح شخصية وتوجيهات من مدربك الذكي</p>
        </div>

        {/* Main Chat Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[650px]">
          {/* Chat Window */}
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl flex flex-col overflow-hidden">
            {/* Chat Header */}
            <div className="border-b border-border p-4 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold">
                  ذ
                </div>
                <div>
                  <h3 className="font-bold text-foreground">مساعدك الذكي</h3>
                  <p className="text-xs text-muted-foreground">متاح دائماً لمساعدتك</p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onFeedback={(helpful) => handleFeedback(message.id, helpful)}
                />
              ))}
              {isLoading && (
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8 shrink-0 mt-1">
                    <AvatarFallback>ذ</AvatarFallback>
                  </Avatar>
                  <div className="flex gap-2 items-end">
                    <div className="w-2 h-2 bg-secondary rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-secondary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    <div className="w-2 h-2 bg-secondary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="border-t border-border p-4 bg-secondary/30">
              <div className="flex items-end gap-3">
                <Input
                  placeholder="اسأل مساعدك الذكي..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="rounded-xl"
                  disabled={isLoading}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={isLoading || !newMessage.trim()}
                  size="sm"
                  className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg h-9 w-9 p-0 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Sidebar - Quick Actions & Suggestions */}
          <div className="lg:col-span-1 space-y-4 overflow-y-auto">
            {/* Quick Actions */}
            <div className="space-y-3">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-orange-500" />
                أسئلة سريعة
              </h3>

              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickAction(action.prompt)}
                  className="w-full text-left bg-card border border-border rounded-xl p-3 hover:border-orange-300 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-all duration-200 group"
                >
                  <div className="text-2xl mb-2">{action.icon}</div>
                  <p className="font-medium text-sm text-foreground group-hover:text-orange-600 dark:text-orange-400">{action.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{action.description}</p>
                </button>
              ))}
            </div>

            {/* Smart Suggestions */}
            <div className="space-y-3">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <Target className="w-4 h-4 text-green-500" />
                توصيات ذكية
              </h3>

              {suggestions.map((suggestion) => (
                <div
                  key={suggestion.id}
                  className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-500/10 dark:to-emerald-500/10 border border-green-200 dark:border-green-500/20 rounded-xl p-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="text-xl">{suggestion.icon}</span>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground">{suggestion.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{suggestion.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="space-y-2">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                إحصائيات
              </h3>

              <div className="bg-card border border-border rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">الأسئلة اليوم</span>
                  <span className="font-bold text-foreground">8</span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">الإجابات المفيدة</span>
                  <span className="font-bold text-green-600 dark:text-green-400">7</span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">وقت المتوسط</span>
                  <span className="font-bold text-foreground">2 دقيقة</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
