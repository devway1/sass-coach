'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store';
import { logoutFromApi } from '@/components/shared/auth-provider';
import { useRequireRole } from '@/components/shared/require-auth';
import { ServerUnreachableNote } from '@/components/dashboard/api-feedback';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Package,
  DollarSign,
  FileText,
  Bell,
  Mail,
  BookOpen,
  Star,
  Settings,
  LogOut,
  Menu,
  Flame,
  ChevronLeft,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { NotificationsBell } from '@/components/dashboard/notifications-bell';
import { api } from '@/lib/api';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { User } from 'lucide-react';

const navItems = [
  { href: '/admin/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/admin/dashboard/clients', label: 'العملاء', icon: Users },
  { href: '/admin/dashboard/coaches', label: 'المدربين', icon: UserCheck },
  { href: '/admin/dashboard/packages', label: 'الباقات', icon: Package },
  { href: '/admin/dashboard/payments', label: 'المدفوعات', icon: DollarSign },
  { href: '/admin/dashboard/exercise-library', label: 'مكتبة التمارين', icon: BookOpen },
  { href: '/admin/dashboard/blog', label: 'المدونة', icon: FileText },
  { href: '/admin/dashboard/stories', label: 'قصص النجاح', icon: Star },
  { href: '/admin/dashboard/notifications', label: 'الإشعارات', icon: Bell },
  { href: '/admin/dashboard/contact-messages', label: 'رسائل التواصل', icon: Mail },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { ready, unreachable } = useRequireRole(['ADMIN', 'SUPER_ADMIN']);

  // Unread contact-messages badge — refetched on every navigation so the
  // count stays consistent with the contact-messages page.
  const [unreadContact, setUnreadContact] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/contact?limit=100');
        const items = data?.items || (Array.isArray(data) ? data : []);
        if (!cancelled) setUnreadContact(items.filter((m: any) => !m.isRead).length);
      } catch { /* badge is an enhancement; navigation still works */ }
    })();
    return () => { cancelled = true; };
  }, [pathname, ready]);

  const contactBadge = unreadContact > 0 ? (
    <span className="mr-auto bg-orange-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
      {unreadContact}
    </span>
  ) : null;

  // Logged-out (or wrong-role) visitors are redirected by the guard; show a
  // neutral loading screen meanwhile — never the dashboard shell or an
  // error card for data that was never going to load.
  // When the API is unreachable, show an honest error with a retry instead
  // of bouncing the signed-in user to the login page.
  if (unreachable) {
    return (
      <div className="min-h-screen bg-secondary/30 flex items-center justify-center">
        <ServerUnreachableNote />
      </div>
    );
  }
  if (!ready) {
    // Session hydration: show the dashboard's shape, not a spinner on a void.
    return (
      <div className="min-h-screen bg-background" dir="rtl">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <DashboardPageSkeleton variant="home" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-card border-l border-border transition-all duration-300 fixed right-0 top-0 bottom-0 z-30',
          sidebarOpen ? 'w-60' : 'w-16'
        )}
      >
        <div className="flex items-center justify-between px-4 h-16 shrink-0 border-b border-border">
          {sidebarOpen ? (
            <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-foreground text-sm">SASS-Coach</span>
                <span className="text-xs text-orange-500 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  مدير النظام
                </span>
              </div>
            </Link>
          ) : (
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center mx-auto">
              <Flame className="w-4 h-4 text-white" />
            </div>
          )}
          {sidebarOpen && (
            <button onClick={() => setSidebarOpen(false)} aria-label="طي القائمة الجانبية" className="text-muted-foreground hover:text-foreground">
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة الجانبية" className="sidebar-link w-full justify-center mb-2">
              <Menu className="w-5 h-5" />
            </button>
          )}
          {navItems.map((item) => (
            <Link
              key={item.href}
              aria-label={item.label}
              href={item.href}
              className={cn('sidebar-link', pathname === item.href && 'sidebar-link-active', !sidebarOpen && 'justify-center px-2')}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {sidebarOpen && <span className="truncate">{item.label}</span>}
              {sidebarOpen && item.href === '/admin/dashboard/contact-messages' && contactBadge}
            </Link>
          ))}
        </nav>

        <div className="px-2 py-4 border-t border-border space-y-1">
          <Link href="/admin/dashboard/settings" aria-label="الإعدادات" className={cn('sidebar-link', pathname === '/admin/dashboard/settings' && 'sidebar-link-active', !sidebarOpen && 'justify-center px-2')}>
            <Settings className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>الإعدادات</span>}
          </Link>
          <button onClick={() => logoutFromApi(router)} className={cn('sidebar-link w-full text-destructive hover:bg-destructive/10', !sidebarOpen && 'justify-center px-2')}>
            <LogOut className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>تسجيل الخروج</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          'fixed right-0 top-0 bottom-0 z-50 w-64 bg-card border-l border-border flex flex-col lg:hidden transition-transform duration-300',
          mobileSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-4 h-16 shrink-0 border-b border-border">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-foreground">SASS-Coach</span>
          </Link>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="إغلاق القائمة"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
              aria-label={item.label}
                href={item.href}
                onClick={() => setMobileSidebarOpen(false)}
                className={cn('sidebar-link', isActive && 'sidebar-link-active')}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.href === '/admin/dashboard/contact-messages' && contactBadge}
              </Link>
            );
          })}
        </nav>

        <div className="px-2 py-4 border-t border-border space-y-1">
          <Link href="/admin/dashboard/settings" onClick={() => setMobileSidebarOpen(false)} className={cn('sidebar-link', pathname === '/admin/dashboard/settings' && 'sidebar-link-active')}>
            <Settings className="w-5 h-5 shrink-0" />
            <span>الإعدادات</span>
          </Link>
          <button onClick={() => logoutFromApi(router)} aria-label="تسجيل الخروج" className="sidebar-link w-full text-destructive hover:bg-destructive/10">
            <LogOut className="w-5 h-5 shrink-0" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <div className={cn('flex-1 flex flex-col min-w-0 transition-all duration-300', sidebarOpen ? 'lg:mr-60' : 'lg:mr-16')}>
        <header className="sticky top-0 z-20 h-16 bg-card/95 backdrop-blur-sm border-b border-border">
          <div className="px-4 sm:px-6 h-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="فتح القائمة"
                className="lg:hidden text-muted-foreground hover:text-foreground"
              >
                <Menu className="w-6 h-6" />
              </button>
              <ShieldCheck className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-semibold text-muted-foreground">لوحة الإدارة</span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <NotificationsBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label="قائمة الحساب" className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-secondary/60 transition-colors text-right">
                    <span className="w-8 h-8 bg-orange-500/20 rounded-xl flex items-center justify-center overflow-hidden text-orange-500 font-bold text-sm shrink-0">
                      <span className="relative flex h-full w-full items-center justify-center">
                        {(user?.full_name || '؟').trim().charAt(0)}
                        {user?.avatar_url && (
                          <img src={user.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                        )}
                      </span>
                    </span>
                    <span className="hidden sm:flex flex-col leading-none">
                      <span className="text-sm font-semibold">{user?.full_name || 'مدير النظام'}</span>
                      <span className="text-[11px] text-muted-foreground mt-1">مدير النظام</span>
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <div className="px-3 py-2">
                    <p className="font-semibold text-foreground text-sm">{user?.full_name || 'مدير النظام'}</p>
                    <p className="text-xs text-muted-foreground">مدير النظام</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/admin/dashboard/profile')}>
                    <User className="w-4 h-4 ml-2" />
                    الملف الشخصي
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/admin/dashboard/settings')}>
                    <Settings className="w-4 h-4 ml-2" />
                    الإعدادات
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => logoutFromApi(router)}>
                    <LogOut className="w-4 h-4 ml-2" />
                    تسجيل الخروج
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 animate-fade-up p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
