'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { cn } from '@/lib/utils';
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
  { href: '/about', label: 'من نحن' },
  { href: '/#pricing', label: 'الباقات' },
  { href: '/contact', label: 'تواصل معنا' },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed top-0 right-0 left-0 z-50 transition-all duration-300',
        isScrolled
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
              <span className="font-bold text-lg text-foreground">SASS-Coach</span>
              <span className="text-xs text-orange-500 font-semibold tracking-wider">PRO</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link, index) =>
              link.children ? (
                <DropdownMenu key={index}>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-accent transition-all duration-200">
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
                      ? 'text-primary bg-accent'
                      : 'text-foreground/70 hover:text-foreground hover:bg-accent'
                  )}
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            <ThemeToggle />
            <Link href="/auth/login">
              <Button variant="ghost" size="sm" className="font-semibold">
                تسجيل الدخول
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="btn-primary shadow-none px-5">
                ابدأ الآن
              </Button>
            </Link>
          </div>

          {/* Mobile Menu */}
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-xl">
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
                    <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="rounded-xl">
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
