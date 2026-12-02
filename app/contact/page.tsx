'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Phone, Mail, MapPin, Clock, Send, MessageCircle, Instagram, Twitter, Facebook, Youtube, Linkedin } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';

interface PlatformSettings {
  supportEmail?: string;
  supportPhone?: string;
  phone?: string;
  address?: string;
  workingHours?: string;
  socialInstagram?: string;
  socialTwitter?: string;
  socialWhatsapp?: string;
  socialFacebook?: string;
  socialYoutube?: string;
  socialLinkedin?: string;
}

/** Owner-configured social values may be full URLs or bare handles/numbers —
 *  normalize them into real links. Returns null when nothing is configured. */
function socialHref(kind: 'instagram' | 'twitter' | 'whatsapp' | 'facebook' | 'youtube' | 'linkedin', raw?: string | null, fallbackPhone?: string): string | null {
  const v = (raw || '').trim();
  if (kind === 'whatsapp') {
    if (v.startsWith('http')) return v;
    const digits = (v || fallbackPhone || '').replace(/\D/g, '');
    return digits ? `https://wa.me/${digits}` : null;
  }
  if (!v) return null;
  if (v.startsWith('http')) return v;
  const handle = v.replace(/^@/, '');
  switch (kind) {
    case 'instagram': return `https://instagram.com/${handle}`;
    case 'twitter': return `https://x.com/${handle}`;
    case 'facebook': return `https://facebook.com/${handle}`;
    case 'youtube': return `https://youtube.com/@${handle}`;
    case 'linkedin': return `https://linkedin.com/in/${handle}`;
  }
}

export default function ContactPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [settings, setSettings] = useState<PlatformSettings | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<PlatformSettings>('/settings/public', { auth: false });
        if (!cancelled && data) setSettings(data);
      } catch {
        if (!cancelled) setSettings(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // EVERYTHING on this page comes from the owner's dashboard settings —
  // the single source of truth. Nothing is hardcoded: a value the owner
  // hasn't set (phone, email, address, working hours) is not shown at all.
  const phoneValue = settings?.phone || settings?.supportPhone || '';
  const emailValue = settings?.supportEmail || '';
  const contactInfo = [
    phoneValue ? { icon: Phone, label: 'الهاتف', value: phoneValue, dir: 'ltr', href: `tel:${phoneValue.replace(/[\s()-]/g, '')}` } : null,
    emailValue ? { icon: Mail, label: 'البريد الإلكتروني', value: emailValue, dir: 'ltr', href: `mailto:${emailValue}` } : null,
    settings?.address ? { icon: MapPin, label: 'الموقع', value: settings.address } : null,
    settings?.workingHours ? { icon: Clock, label: 'ساعات العمل', value: settings.workingHours } : null,
  ].filter(Boolean) as any[];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await api.post('/contact', {
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        subject: form.subject,
        message: form.message,
      }, { auth: false });
      toast.success('تم إرسال رسالتك بنجاح! سنرد عليك خلال 24 ساعة.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'تعذر إرسال الرسالة، حاول مجدداً');
      } else {
        toast.error('تعذر الاتصال بالخادم، حاول مجدداً لاحقاً');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        {/* Header */}
        <section className="gradient-hero pt-36 pb-16">
          <div className="container-custom text-center">
            <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 mb-4">تواصل معنا</Badge>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-3">كيف يمكننا مساعدتك؟</h1>
            <p className="text-gray-300 max-w-lg mx-auto">
              فريقنا جاهز للإجابة على استفساراتك ومساعدتك في اتخاذ القرار الصحيح
            </p>
          </div>
        </section>

        <div className="container-custom py-12">
          <div className="grid lg:grid-cols-5 gap-10 max-w-5xl mx-auto">
            {/* Contact Info */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <h2 className="text-xl font-black text-foreground mb-4">معلومات التواصل</h2>
                <div className="space-y-4">
                  {contactInfo.map((item, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-orange-50 dark:bg-orange-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <item.icon className="w-5 h-5 text-orange-500" />
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground font-medium">{item.label}</div>
                        {(item as any).href ? (
                          <a
                            href={(item as any).href}
                            className="block text-foreground font-semibold text-sm mt-0.5 hover:text-orange-500 transition-colors"
                            dir={(item as any).dir || 'rtl'}
                          >
                            {item.value}
                          </a>
                        ) : (
                          <div
                            className="text-foreground font-semibold text-sm mt-0.5"
                            dir={(item as any).dir || 'rtl'}
                          >
                            {item.value}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social — real links from the owner's settings (admin → الإعدادات → عام).
                  WhatsApp falls back to the configured support phone via wa.me.
                  Networks the owner hasn't configured are not rendered as dead buttons. */}
              {(() => {
                const phone = settings?.phone || settings?.supportPhone || '';
                const socials = [
                  { icon: Facebook, label: 'Facebook', color: 'hover:bg-blue-600', href: socialHref('facebook', settings?.socialFacebook) },
                  { icon: Instagram, label: 'Instagram', color: 'hover:bg-pink-500', href: socialHref('instagram', settings?.socialInstagram) },
                  { icon: Twitter, label: 'Twitter', color: 'hover:bg-sky-500', href: socialHref('twitter', settings?.socialTwitter) },
                  { icon: Youtube, label: 'YouTube', color: 'hover:bg-red-600', href: socialHref('youtube', settings?.socialYoutube) },
                  { icon: Linkedin, label: 'LinkedIn', color: 'hover:bg-blue-700', href: socialHref('linkedin', settings?.socialLinkedin) },
                  { icon: MessageCircle, label: 'WhatsApp', color: 'hover:bg-green-500', href: socialHref('whatsapp', settings?.socialWhatsapp, phone) },
                ].filter((s) => !!s.href);
                if (socials.length === 0) return null;
                return (
                  <div>
                    <h3 className="font-bold text-foreground mb-3">تابعنا على السوشيال</h3>
                    <div className="flex items-center gap-3">
                      {socials.map((social) => (
                        <a
                          key={social.label}
                          href={social.href!}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={social.label}
                          className={`w-11 h-11 rounded-xl bg-secondary text-muted-foreground hover:text-white transition-all duration-200 flex items-center justify-center ${social.color}`}
                        >
                          <social.icon className="w-5 h-5" />
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Quick links */}
              <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-2xl p-5">
                <h3 className="font-bold text-orange-700 dark:text-orange-400 mb-3">هل تريد الاشتراك؟</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  ابدأ رحلتك مباشرة بالتسجيل في برنامجنا الاحترافي
                </p>
                <a
                  href="/register"
                  className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-colors"
                >
                  سجّل الآن
                </a>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-3">
              <div className="bg-card border border-border rounded-3xl p-8 shadow-sm">
                <h2 className="text-xl font-black text-foreground mb-6">أرسل لنا رسالة</h2>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label className="font-semibold">الاسم الكامل *</Label>
                      <Input
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="محمد أحمد"
                        className="h-11"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-semibold">البريد الإلكتروني *</Label>
                      <Input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="example@email.com"
                        className="h-11"
                        dir="ltr"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label className="font-semibold">رقم الهاتف</Label>
                      <Input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="01xxxxxxxxx"
                        className="h-11"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-semibold">الموضوع *</Label>
                      <Input
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder="استفسار عن البرنامج"
                        className="h-11"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">رسالتك *</Label>
                    <Textarea
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="اكتب رسالتك هنا..."
                      rows={5}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        جاري الإرسال...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Send className="w-4 h-4" />
                        إرسال الرسالة
                      </div>
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
