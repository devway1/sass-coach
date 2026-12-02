'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, Phone, Mail, MapPin, ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';

interface PlatformSettings {
  supportEmail?: string;
  supportPhone?: string;
  phone?: string;
  address?: string;
}

// Real contact details from the platform settings (GET /settings, public).
// Falls back to the values actually configured in settings if the API fails.
const FALLBACK_SETTINGS: Required<Pick<PlatformSettings, 'supportEmail' | 'supportPhone' | 'address'>> = {
  supportEmail: 'support@sass-coach.com',
  supportPhone: '+966500000000',
  address: 'الرياض، المملكة العربية السعودية',
};

const footerLinks = {
  platform: {
    title: 'المنصة',
    links: [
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

  const email = settings?.supportEmail || FALLBACK_SETTINGS.supportEmail;
  const phone = settings?.supportPhone || settings?.phone || FALLBACK_SETTINGS.supportPhone;
  const address = settings?.address || FALLBACK_SETTINGS.address;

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

            {/* Contact Info */}
            <div className="space-y-3">
              <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-3 text-sm text-muted-foreground hover:text-orange-500 transition-colors w-fit">
                <Phone className="w-4 h-4 text-orange-500 shrink-0" />
                <span dir="ltr">{phone}</span>
              </a>
              <a href={`mailto:${email}`} className="flex items-center gap-3 text-sm text-muted-foreground hover:text-orange-500 transition-colors w-fit">
                <Mail className="w-4 h-4 text-orange-500 shrink-0" />
                <span>{email}</span>
              </a>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                <span>{address}</span>
              </div>
            </div>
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
