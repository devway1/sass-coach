'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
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
  Utensils,
  Dumbbell,
  BarChart3,
  MessageCircle,
  Bot,
  Trophy,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Flame,
  ChevronLeft,
  CreditCard,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { NotificationsBell } from '@/components/dashboard/notifications-bell';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const navItems = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/dashboard/subscription', label: 'الاشتراك', icon: CreditCard },
  { href: '/dashboard/nutrition', label: 'النظام الغذائي', icon: Utensils },
  { href: '/dashboard/training', label: 'التدريب', icon: Dumbbell },
  { href: '/dashboard/progress', label: 'التقدم والقياسات', icon: BarChart3 },
  { href: '/dashboard/messages', label: 'الرسائل', icon: MessageCircle },
  { href: '/dashboard/ai-coach', label: 'المساعد الذكي', icon: Bot },
  { href: '/dashboard/achievements', label: 'الإنجازات', icon: Trophy },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const ROLE_LABELS: Record<string, string> = { client: 'عميل', coach: 'مدرب', admin: 'مدير النظام' };
export function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/conversations');
        const items = Array.isArray(data) ? data : data?.items || [];
        const total = items.reduce((sum: number, c: any) => sum + (c.unreadCount || 0), 0);
        if (!cancelled) setUnread(total);
      } catch { /* badge stays hidden offline */ }
    })();
    return () => { cancelled = true; };
  }, []);
  const displayItems: Array<{ href: string; label: string; icon: any; badge?: number }> = navItems.map((it) =>
    it.href === '/dashboard/messages' ? { ...it, badge: unread > 0 ? unread : undefined } : it
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { ready, unreachable } = useRequireRole(['TRAINEE']);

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
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-card border-l border-border transition-all duration-300 fixed right-0 top-0 bottom-0 z-30',
          sidebarOpen ? 'w-60' : 'w-16'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 h-16 shrink-0 border-b border-border">
          {sidebarOpen ? (
            <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-bold text-foreground text-sm truncate">SASS-Coach</span>
                <span className="text-xs text-orange-500 font-semibold">عميل</span>
              </div>
            </Link>
          ) : (
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center mx-auto">
              <Flame className="w-4 h-4 text-white" />
            </div>
          )}
          {sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(false)} aria-label="طي القائمة الجانبية"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {displayItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
              aria-label={item.label}
                href={item.href}
                className={cn(
                  'sidebar-link relative',
                  isActive && 'sidebar-link-active',
                  !sidebarOpen && 'justify-center px-2'
                )}
                title={!sidebarOpen ? item.label : undefined}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {sidebarOpen && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <Badge className="bg-orange-500 text-white text-xs h-5 min-w-5 flex items-center justify-center px-1.5">
                        {item.badge}
                      </Badge>
                    )}
                  </>
                )}
                {!sidebarOpen && item.badge && (
                  <div className="absolute top-1.5 left-1.5 w-2 h-2 bg-orange-500 rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="px-2 py-4 border-t border-border space-y-1">
          {!sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة الجانبية"
              className="sidebar-link w-full justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Link
            href="/dashboard/settings"
            aria-label="الإعدادات"
            className={cn(
              'sidebar-link',
              (pathname === '/dashboard/settings' || pathname === '/dashboard/profile') && 'sidebar-link-active',
              !sidebarOpen && 'justify-center px-2'
            )}
          >
            <Settings className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>الإعدادات</span>}
          </Link>
          <button
            onClick={() => logoutFromApi(router)} aria-label="تسجيل الخروج"
            className={cn('sidebar-link w-full text-destructive hover:text-destructive hover:bg-destructive/10', !sidebarOpen && 'justify-center px-2')}
          >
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
            onClick={() => setMobileSidebarOpen(false)} aria-label="إغلاق القائمة"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {displayItems.map((item) => {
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
                {item.badge && (
                  <Badge className="bg-orange-500 text-white text-xs h-5 min-w-5 flex items-center justify-center px-1.5">
                    {item.badge}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-2 py-4 border-t border-border space-y-1">
          <Link
            href="/dashboard/settings"
            aria-label="الإعدادات"
            onClick={() => setMobileSidebarOpen(false)}
            className={cn('sidebar-link', (pathname === '/dashboard/settings' || pathname === '/dashboard/profile') && 'sidebar-link-active')}
          >
            <Settings className="w-5 h-5 shrink-0" />
            <span>الإعدادات</span>
          </Link>
          <button
            onClick={() => logoutFromApi(router)} aria-label="تسجيل الخروج"
            className="sidebar-link w-full text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-300',
          sidebarOpen ? 'lg:mr-60' : 'lg:mr-16'
        )}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-card/95 backdrop-blur-sm border-b border-border">
          <div className="px-4 sm:px-6 h-full flex items-center justify-between gap-4">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileSidebarOpen(true)} aria-label="فتح القائمة"
              className="lg:hidden text-muted-foreground hover:text-foreground"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Page title placeholder */}
            <div className="flex-1" />

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <NotificationsBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label="قائمة الحساب" className="w-9 h-9 rounded-xl overflow-hidden ring-2 ring-border hover:ring-orange-300 transition-all bg-orange-500/[0.15] text-orange-500 font-bold text-sm flex items-center justify-center">
                    <span className="relative flex h-full w-full items-center justify-center">
                        {(user?.full_name || '؟').trim().charAt(0)}
                        {user?.avatar_url && (
                          <img src={user.avatar_url} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                        )}
                      </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <div className="px-3 py-2">
                    <p className="font-semibold text-foreground text-sm">{user?.full_name || 'المستخدم'}</p>
                    <p className="text-xs text-muted-foreground">{ROLE_LABELS[user?.role || 'client']}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
                    <User className="w-4 h-4 ml-2" />
                    الملف الشخصي
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>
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

        {/* Page Content */}
        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
