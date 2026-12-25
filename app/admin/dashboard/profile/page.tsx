'use client';

import { AdminLayout } from '@/components/dashboard/admin-layout';
import { AccountProfile } from '@/components/dashboard/account-profile';
import { User } from 'lucide-react';

/**
 * The admin's OWN account profile. The account menu's «الملف الشخصي» lands
 * here; «الإعدادات» goes to the platform settings (/admin/dashboard/settings)
 * — two different pages. Data via GET/PATCH /auth/me (self-only).
 */
export default function AdminProfilePage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <User className="w-6 h-6 text-orange-500" />
            الملف الشخصي
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">بيانات حسابك الشخصي كمدير للمنصة</p>
        </div>
        <AccountProfile roleLabel="مدير النظام" />
      </div>
    </AdminLayout>
  );
}
