'use client';

import { useEffect, useState } from 'react';
import { api, ApiError, mapApiUser } from '@/lib/api';
import { useAuthStore } from '@/store';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { ErrorState } from '@/components/dashboard/api-feedback';
import { FormSkeleton } from '@/components/dashboard/skeletons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { CalendarDays, Mail, Phone, Save } from 'lucide-react';

/**
 * Self-profile body shared by the admin and coach «الملف الشخصي» pages —
 * the same identity-card pattern as the trainee profile page
 * (app/dashboard/profile), backed by the existing self-service endpoints:
 * GET /auth/me (load), PATCH /auth/me (name + phone; self-only, Zod-validated
 * server-side) and POST /auth/me/avatar (via AvatarUpload). Email is shown
 * read-only: no verified email-change flow exists, so it is not editable here.
 * Role-specific extras (e.g. the coach's public profile) render via children.
 */
export function AccountProfile({ roleLabel, children }: { roleLabel: string; children?: React.ReactNode }) {
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<any>('/auth/me');
        setMe(data);
        const user = data?.user || {};
        setFullName(user.fullName || '');
        setPhone(user.phone || '');
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const user = me?.user || {};

  const handleSave = async () => {
    if (fullName.trim().length < 2) { toast.error('أدخل الاسم الكامل'); return; }
    setSaving(true);
    try {
      const updated = await api.patch<any>('/auth/me', {
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
      });
      const updatedUser = updated?.user || updated;
      if (updatedUser) {
        useAuthStore.getState().setUser(mapApiUser(updatedUser));
        setMe((prev: any) => ({ ...prev, user: updatedUser }));
      }
      toast.success('تم حفظ بياناتك بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البيانات');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <FormSkeleton fields={4} />;
  if (error) return <ErrorState title="تعذّر تحميل ملفك الشخصي" onRetry={() => window.location.reload()} />;

  return (
    <div className="space-y-6">
      {/* Identity card — same pattern as the trainee profile page */}
      <div className="bg-card border border-border rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
        <AvatarUpload initialUrl={user.avatarUrl || undefined} fallback={(user.fullName || '؟').slice(0, 1)} />
        <div className="text-center sm:text-right space-y-1.5">
          <h2 className="text-xl font-black text-foreground flex items-center gap-2 justify-center sm:justify-start">
            {user.fullName || '—'}
            <Badge className="bg-orange-500/[0.15] text-orange-600 dark:text-orange-400 border-0 font-semibold">{roleLabel}</Badge>
          </h2>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start">
            <Mail className="w-4 h-4" /> {user.email || '—'}
          </p>
          {user.phone && (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start">
              <Phone className="w-4 h-4" /> {user.phone}
            </p>
          )}
          {user.createdAt && (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start">
              <CalendarDays className="w-4 h-4" />
              عضو منذ {new Date(user.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long' })}
            </p>
          )}
        </div>
      </div>

      {/* Personal data — editable via PATCH /auth/me */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="font-bold text-foreground mb-4">البيانات الشخصية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">الاسم الكامل</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="الاسم الكامل" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">رقم الهاتف</Label>
            <Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20..." />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">البريد الإلكتروني</Label>
            <Input value={user.email || ''} disabled readOnly />
            <p className="text-xs text-muted-foreground">البريد الإلكتروني للاطّلاع فقط — لا يمكن تغييره من هنا.</p>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">الدور</Label>
            <Input value={roleLabel} disabled readOnly />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={handleSave} disabled={saving} className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
            <Save className="w-4 h-4 ml-2" />
            {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </Button>
        </div>
      </div>

      {children}
    </div>
  );
}
