'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, Phone, Mail, MapPin, ArrowLeft, Instagram, Twitter, MessageCircle, Facebook, Youtube, Linkedin } from 'lucide-react';
import { api } from '@/lib/api';

interface PlatformSettings {
  supportEmail?: string;
  supportPhone?: string;
  phone?: string;
  address?: string;
  socialInstagram?: string;
  socialTwitter?: string;
  socialWhatsapp?: string;
  socialFacebook?: string;
  socialYoutube?: string;
  socialLinkedin?: string;
}

/** Owner-configured social values may be full URLs or bare handles/numbers —
 *  normalize them into real links. Returns null when nothing is configured,
 *  and unconfigured networks are never rendered (owner spec: an empty link
 *  means the icon does not appear at all). */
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

const footerLinks = {
  platform: {
    title: 'المنصة',
    links: [
      { href: '/coaches', label: 'المدربين' },
      { href: '/calculator', label: 'حاسبة السعرات' },
      { href: '/results', label: 'نتائج العملاء' },
      { href: '/blog', label: 'المدونة' },
      { href: '/pricing', label: 'الباقات والأسعار' },
    ],
  },
  company: {
    title: 'الشركة',
    links: [
      { href: '/about', label: 'من نحن' },
      { href: '/contact', label: 'تواصل معنا' },
      { href: '/faq', label: 'الأسئلة الشائعة' },
      { href: '/privacy', label: 'سياسة الخصوصية' },
      { href: '/terms', label: 'الشروط والأحكام' },
    ],
  },
  services: {
    title: 'الخدمات',
    links: [
      { href: '/register', label: 'الاشتراك في البرنامج' },
      { href: '/auth/login', label: 'دخول العملاء' },
      { href: '/auth/login', label: 'دخول المدربين' },
    ],
  },
};

export function Footer() {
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

  // Contact data comes ONLY from the owner's dashboard settings — no
  // hardcoded defaults: a value the owner hasn't set is simply not shown.
  const email = settings?.supportEmail || '';
  const phone = settings?.phone || settings?.supportPhone || '';
  const address = settings?.address || '';
  const socials = [
    { icon: Facebook, label: 'Facebook', href: socialHref('facebook', settings?.socialFacebook) },
    { icon: Instagram, label: 'Instagram', href: socialHref('instagram', settings?.socialInstagram) },
    { icon: Twitter, label: 'Twitter', href: socialHref('twitter', settings?.socialTwitter) },
    { icon: Youtube, label: 'YouTube', href: socialHref('youtube', settings?.socialYoutube) },
    { icon: Linkedin, label: 'LinkedIn', href: socialHref('linkedin', settings?.socialLinkedin) },
    { icon: MessageCircle, label: 'WhatsApp', href: socialHref('whatsapp', settings?.socialWhatsapp, phone) },
  ].filter((s) => !!s.href);

  return (
    <footer className="bg-background border-t border-border">
      {/* Main Footer */}
      <div className="container-custom py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-6">
            <Link href="/" className="flex items-center gap-2.5 w-fit">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-xl text-foreground">SASS-Coach</span>
                <span className="text-xs text-orange-500 font-bold tracking-wider">PRO</span>
              </div>
            </Link>

            <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
              منصة التدريب الرياضي الاحترافية المتخصصة في تحويل الأجساد وبناء عادات صحية دائمة مع
              متابعة شخصية متكاملة.
            </p>

            {/* Contact Info — from the owner's settings only */}
            <div className="space-y-3">
              {phone && (
                <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-3 text-sm text-muted-foreground hover:text-orange-500 transition-colors w-fit">
                  <Phone className="w-4 h-4 text-orange-500 shrink-0" />
                  <span dir="ltr">{phone}</span>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-3 text-sm text-muted-foreground hover:text-orange-500 transition-colors w-fit">
                  <Mail className="w-4 h-4 text-orange-500 shrink-0" />
                  <span>{email}</span>
                </a>
              )}
              {address && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                  <span>{address}</span>
                </div>
              )}
            </div>

            {/* Socials — only the networks the owner actually configured */}
            {socials.length > 0 && (
              <div className="flex items-center gap-2.5">
                {socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href!}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="w-9 h-9 rounded-lg bg-secondary text-muted-foreground hover:bg-orange-500 hover:text-white transition-all duration-200 flex items-center justify-center"
                  >
                    <social.icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Links Columns */}
          {Object.values(footerLinks).map((section) => (
            <div key={section.title} className="space-y-5">
              <h3 className="font-bold text-foreground text-sm">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={`${link.href}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-orange-500 transition-colors duration-200 flex items-center gap-1.5 group"
                    >
                      <ArrowLeft className="w-3 h-3 opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-200" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border">
        <div className="container-custom py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground text-center sm:text-right">
            © {new Date().getFullYear()} SASS-Coach. جميع الحقوق محفوظة.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              الخصوصية
            </Link>
            <span className="text-muted-foreground">•</span>
            <Link href="/terms" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              الشروط
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
