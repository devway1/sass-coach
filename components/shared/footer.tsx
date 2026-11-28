import Link from 'next/link';
import { Flame, Instagram, Twitter, Youtube, Phone, Mail, MapPin, ArrowLeft } from 'lucide-react';

const footerLinks = {
  platform: {
    title: 'المنصة',
    links: [
      { href: '/calculator', label: 'حاسبة السعرات' },
      { href: '/results', label: 'نتائج العملاء' },
      { href: '/blog', label: 'المدونة' },
      { href: '/#pricing', label: 'الباقات والأسعار' },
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

const socialLinks = [
  { href: '#', icon: Instagram, label: 'Instagram' },
  { href: '#', icon: Twitter, label: 'Twitter' },
  { href: '#', icon: Youtube, label: 'YouTube' },
];

export function Footer() {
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
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Phone className="w-4 h-4 text-orange-500 shrink-0" />
                <span dir="ltr">+966 50 000 0000</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Mail className="w-4 h-4 text-orange-500 shrink-0" />
                <span>info@fitcoach.pro</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                <span>الرياض، المملكة العربية السعودية</span>
              </div>
            </div>

            {/* Social Links */}
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <Link
                  key={social.label}
                  href={social.href}
                  className="w-9 h-9 rounded-xl bg-secondary hover:bg-orange-500 text-muted-foreground hover:text-white flex items-center justify-center transition-all duration-200 hover:shadow-lg hover:shadow-orange-500/25"
                  aria-label={social.label}
                >
                  <social.icon className="w-4 h-4" />
                </Link>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          {Object.values(footerLinks).map((section) => (
            <div key={section.title} className="space-y-5">
              <h3 className="font-bold text-foreground text-sm">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.href}>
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
