'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { cn } from '@/lib/utils';
import { tokenStore } from '@/lib/api';
import { useAuthStore } from '@/store';
import {
  Menu,
  Dumbbell,
  ChevronDown,
  X,
  Flame,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const navLinks = [
  { href: '/', label: 'الرئيسية' },
  {
    label: 'المنصة',
    children: [
      { href: '/calculator', label: 'حاسبة السعرات' },
      { href: '/results', label: 'نتائج العملاء' },
      { href: '/blog', label: 'المدونة' },
    ],
  },
  { href: '/coaches', label: 'المدربين' },
  { href: '/about', label: 'من نحن' },
  { href: '/pricing', label: 'الباقات' },
  { href: '/contact', label: 'تواصل معنا' },
];

export function Navbar({ variant = 'hero' }: { variant?: 'hero' | 'plain' | 'home' }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  // A stored token means a signed-in user even before /auth/me hydrates the
  // store, so the header never flashes "login" for a returning user.
  const [hasToken, setHasToken] = useState(false);
  useEffect(() => { setHasToken(!!tokenStore.access); }, [isAuthenticated]);
  const loggedIn = isAuthenticated || hasToken;
  // Store roles are client/coach/admin (mapApiUser) — not the API enum.
  const dashboardHome =
    user?.role === 'coach' ? '/coach/dashboard' : user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 'hero' pages open with an always-dark band: while the header is
  // transparent (not scrolled) its content sits on that dark band in BOTH
  // themes, so it must use light colors — themed foreground is near-black in
  // light mode and disappears on the navy gradient. 'plain' pages start with
  // themed (light) content, so the header uses its solid style from the top.
  const overHero = variant !== 'plain' && !isScrolled;
  // Home hero is theme-aware (light gym in light mode, dark arena in dark
  // mode); inner-page hero bands stay dark in both themes.
  const heroText = variant === 'home' ? 'text-foreground dark:text-white' : 'text-white';
  const heroLink = variant === 'home'
    ? 'text-foreground/70 hover:text-foreground hover:bg-foreground/5 dark:text-white/75 dark:hover:text-white dark:hover:bg-white/10'
    : 'text-white/75 hover:text-white hover:bg-white/10';
  const heroActive = variant === 'home' ? 'text-primary bg-accent dark:text-white dark:bg-white/[0.15]' : 'text-white bg-white/[0.15]';
  const heroGhost = variant === 'home'
    ? 'text-foreground hover:bg-foreground/5 hover:text-foreground dark:text-white dark:hover:bg-white/10 dark:hover:text-white'
    : 'text-white hover:bg-white/10 hover:text-white';
  const solid = !overHero;

  return (
    <header
      className={cn(
        'fixed top-0 right-0 left-0 z-50 transition-all duration-300',
        solid
          ? 'bg-background/95 backdrop-blur-md shadow-sm border-b border-border'
          : 'bg-transparent'
      )}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30 group-hover:shadow-orange-500/50 transition-shadow">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col leading-none">
              <span className={cn('font-bold text-lg', overHero ? heroText : 'text-foreground')}>SASS-Coach</span>
              <span className="text-xs text-orange-500 font-semibold tracking-wider">PRO</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link, index) =>
              link.children ? (
                <DropdownMenu key={index}>
                  <DropdownMenuTrigger asChild>
                    <button className={cn('flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200', overHero ? heroLink : 'text-foreground/70 hover:text-foreground hover:bg-accent')}>
                      {link.label}
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="min-w-[160px]">
                    {link.children.map((child) => (
                      <DropdownMenuItem key={child.href} asChild>
                        <Link href={child.href} className="font-medium">
                          {child.label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  key={link.href}
                  href={link.href!}
                  className={cn(
                    'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                    pathname === link.href
                      ? overHero
                        ? heroActive
                        : 'text-primary bg-accent'
                      : overHero
                        ? heroLink
                        : 'text-foreground/70 hover:text-foreground hover:bg-accent'
                  )}
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>

          {/* CTA Buttons — a signed-in user goes to their dashboard instead
              of seeing "login / start now" (QA 2026-11-30: /pricing header
              showed login buttons to a logged-in trainee). */}
          <div className="hidden lg:flex items-center gap-3">
            <span className={cn(overHero && (variant === 'home' ? '[&_button]:text-foreground dark:[&_button]:text-white' : '[&_button]:text-white [&_button:hover]:bg-white/10'))}>
              <ThemeToggle />
            </span>
            {loggedIn ? (
              <Link href={dashboardHome}>
                <Button size="sm" className="btn-primary shadow-none px-5">
                  لوحة التحكم
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/auth/login">
                  <Button variant="ghost" size="sm" className={cn('font-semibold', overHero && heroGhost)}>
                    تسجيل الدخول
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="btn-primary shadow-none px-5">
                    ابدأ الآن
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu */}
          <div className="flex items-center gap-2 lg:hidden">
            <span className={cn(overHero && (variant === 'home' ? '[&_button]:text-foreground dark:[&_button]:text-white' : '[&_button]:text-white [&_button:hover]:bg-white/10'))}>
              <ThemeToggle />
            </span>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="فتح القائمة" className={cn('rounded-xl', overHero && heroGhost)}>
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] p-0">
                <div className="flex flex-col h-full">
                  <div className="flex items-center justify-between px-6 py-5 border-b border-border">
                    <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                        <Flame className="w-4 h-4 text-white" />
                      </div>
                      <span className="font-bold text-foreground">SASS-Coach</span>
                    </Link>
                    <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="إغلاق القائمة" className="rounded-xl">
                      <X className="w-5 h-5" />
                    </Button>
                  </div>

                  <nav className="flex-1 px-4 py-6 space-y-1">
                    {navLinks.map((link, index) =>
                      link.children ? (
                        <div key={index} className="space-y-1">
                          <span className="block px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            {link.label}
                          </span>
                          {link.children.map((child) => (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={() => setMobileOpen(false)}
                              className="block px-4 py-2.5 rounded-xl text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-accent transition-all duration-200 mr-2"
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <Link
                          key={link.href}
                          href={link.href!}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            'block px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                            pathname === link.href
                              ? 'text-primary bg-accent font-semibold'
                              : 'text-foreground/70 hover:text-foreground hover:bg-accent'
                          )}
                        >
                          {link.label}
                        </Link>
                      )
                    )}
                  </nav>

                  <div className="px-4 py-6 border-t border-border space-y-3">
                    {loggedIn ? (
                      <Link href={dashboardHome} onClick={() => setMobileOpen(false)}>
                        <Button className="w-full btn-primary shadow-none rounded-xl">
                          لوحة التحكم
                        </Button>
                      </Link>
                    ) : (
                      <>
                        <Link href="/auth/login" onClick={() => setMobileOpen(false)}>
                          <Button variant="outline" className="w-full rounded-xl font-semibold">
                            تسجيل الدخول
                          </Button>
                        </Link>
                        <Link href="/register" onClick={() => setMobileOpen(false)}>
                          <Button className="w-full btn-primary shadow-none rounded-xl">
                            ابدأ رحلتك الآن
                          </Button>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
