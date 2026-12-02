import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Flame, Home, LayoutDashboard } from 'lucide-react';

/**
 * Branded Arabic 404 (full-sweep 2026-12-02) — the app had no not-found.tsx,
 * so unknown URLs fell back to Next's default English page with no way back.
 */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-500/[0.15] flex items-center justify-center">
          <Flame className="w-8 h-8 text-orange-500" />
        </div>
        <div>
          <p className="text-6xl font-black text-foreground mb-2">404</p>
          <h1 className="text-2xl font-black text-foreground mb-3">الصفحة غير موجودة</h1>
          <p className="text-muted-foreground leading-relaxed">
            الرابط الذي فتحته غير موجود أو تم نقله. تأكد من الرابط أو ارجع إلى الصفحة الرئيسية.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/">
            <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-11 px-6 font-semibold w-full sm:w-auto">
              <Home className="w-4 h-4 ml-2" />
              الصفحة الرئيسية
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline" className="rounded-xl h-11 px-6 font-semibold w-full sm:w-auto">
              <LayoutDashboard className="w-4 h-4 ml-2" />
              لوحة التحكم
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
