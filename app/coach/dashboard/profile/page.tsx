'use client';

import { CoachLayout } from '@/components/dashboard/coach-layout';
import { AccountProfile } from '@/components/dashboard/account-profile';
import { CoachProfileExtras } from '@/components/dashboard/coach-profile-extras';
import { User } from 'lucide-react';

/**
 * The coach's OWN account profile. The account menu's «الملف الشخصي» lands
 * here; «الإعدادات» goes to the coach settings (/coach/dashboard/settings)
 * — two different pages. Personal data via GET/PATCH /auth/me, public
 * coaching profile via PATCH /coaches/me/profile.
 */
export default function CoachProfilePage() {
  return (
    <CoachLayout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <User className="w-6 h-6 text-orange-500" />
            الملف الشخصي
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">بيانات حسابك وملفك المهني الذي يراه المتدربون</p>
        </div>
        <AccountProfile roleLabel="مدرب">
          <CoachProfileExtras />
        </AccountProfile>
      </div>
    </CoachLayout>
  );
}
