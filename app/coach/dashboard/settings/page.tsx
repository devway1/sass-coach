'use client';

import { useEffect, useState } from 'react';
import { api, ApiError, mapApiUser } from '@/lib/api';
import { useAuthStore } from '@/store';
import { toast } from 'sonner';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { FormSkeleton } from '@/components/dashboard/skeletons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, User, Bell, Lock, X, Plus } from 'lucide-react';

/**
 * Notification preferences are REAL backend preferences — the same store
 * the trainee settings page uses (GET/PATCH /auth/me/notification-prefs,
 * User.notificationPrefs). Each key gates a delivery category server-side
 * in notify(): 'messages' → coachMessages (client chat), 'workout' →
 * workoutReminders (new weekly check-ins), 'achievements', the weekly
 * report, campaigns → offers, plus the email copies switch. (This tab
 * previously kept invented keys in localStorage that gated nothing.)
 */
type NotifPrefs = {
  email: boolean;
  workoutReminders: boolean;
  nutritionReminders: boolean;
  coachMessages: boolean;
  achievements: boolean;
  weeklyReport: boolean;
  offers: boolean;
};

const defaultPrefs: NotifPrefs = {
  email: true,
  workoutReminders: true,
  nutritionReminders: true,
  coachMessages: true,
  achievements: true,
  weeklyReport: true,
  offers: true,
};

const NOTIF_ITEMS: { key: keyof NotifPrefs; label: string; description: string }[] = [
  { key: 'coachMessages', label: 'رسائل العملاء', description: 'إخطارات عند استقبال رسائل من عملائك — إيقافها يوقف إشعارات الرسائل فقط، والرسائل نفسها تصلك عادي' },
  { key: 'workoutReminders', label: 'متابعات العملاء الأسبوعية', description: 'إخطار عند إرسال عميل متابعة أسبوعية جديدة بانتظار مراجعتك' },
  { key: 'nutritionReminders', label: 'تذكيرات التغذية', description: 'تنبيهات متعلقة بخطط عملائك الغذائية' },
  { key: 'achievements', label: 'الإنجازات', description: 'تنبيهات متعلقة بإنجازات عملائك' },
  { key: 'weeklyReport', label: 'التقرير الأسبوعي', description: 'ملخص أسبوعي لأداء عملائك وتقدمهم' },
  { key: 'offers', label: 'العروض والأخبار', description: 'عروض المنصة وأخبار الإدارة' },
  { key: 'email', label: 'إشعارات البريد الإلكتروني', description: 'نسخة بريدية من الإشعارات القابلة للإيقاف (الإشعارات المهمة كالدفع تصل دائماً داخل المنصة)' },
];

function asStringArray(v: any): string[] {
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
}

export default function CoachSettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Profile (GET /auth/me -> user) + coach profile (GET /auth/me -> coachProfile)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Coach profile extras (PATCH /coaches/me/profile)
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [certifications, setCertifications] = useState<string[]>([]);
  const [experienceYears, setExperienceYears] = useState('');
  const [isAcceptingClients, setIsAcceptingClients] = useState(true);
  const [newSpecialization, setNewSpecialization] = useState('');
  const [newCertification, setNewCertification] = useState('');
  const [savingSpecs, setSavingSpecs] = useState(false);

  // Notification preferences (backend — GET/PATCH /auth/me/notification-prefs)
  const [prefs, setPrefs] = useState<NotifPrefs>(defaultPrefs);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  // Security (POST /auth/change-password)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingSecurity, setSavingSecurity] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/auth/me');
        const user = data?.user || data;
        const coachProfile = data?.coachProfile || null;
        if (cancelled) return;
        setFullName(user?.fullName || '');
        setEmail(user?.email || '');
        setPhone(user?.phone || '');
        setAvatarUrl(user?.avatarUrl || undefined);
        setBio(coachProfile?.bio || '');
        setSpecializations(asStringArray(coachProfile?.specializations));
        setCertifications(asStringArray(coachProfile?.certifications));
        setExperienceYears(coachProfile?.experienceYears != null ? String(coachProfile.experienceYears) : '');
        setIsAcceptingClients(coachProfile?.isAcceptingClients !== false);
      } catch {
        if (!cancelled) setLoadError('تعذر تحميل بيانات حسابك من الخادم.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    (async () => {
      try {
        const saved = await api.get<NotifPrefs>('/auth/me/notification-prefs');
        if (!cancelled && saved) setPrefs({ ...defaultPrefs, ...saved });
      } catch { /* defaults stay until the server answers */ } finally {
        if (!cancelled) setPrefsLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const updatePref = async (key: keyof NotifPrefs, value: boolean) => {
    const prev = prefs;
    setPrefs({ ...prefs, [key]: value });
    try {
      const saved = await api.patch<NotifPrefs>('/auth/me/notification-prefs', { [key]: value });
      if (saved) setPrefs({ ...defaultPrefs, ...saved });
    } catch (e) {
      setPrefs(prev);
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ تفضيلات التنبيهات');
    }
  };

  const handleSaveProfile = async () => {
    if (fullName.trim().length < 2) { toast.error('أدخل الاسم الكامل'); return; }
    setSavingProfile(true);
    try {
      const updated = await api.patch<any>('/auth/me', { fullName: fullName.trim(), phone: phone.trim() || undefined });
      await api.patch('/coaches/me/profile', { bio: bio.trim() });
      const user = updated?.user || updated;
      if (user) useAuthStore.getState().setUser(mapApiUser(user));
      toast.success('تم حفظ بياناتك بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ البيانات');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSpecs = async () => {
    setSavingSpecs(true);
    try {
      await api.patch('/coaches/me/profile', {
        specializations,
        certifications,
        experienceYears: experienceYears === '' ? undefined : Number(experienceYears),
        isAcceptingClients,
      });
      toast.success('تم حفظ التخصصات بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ التخصصات');
    } finally {
      setSavingSpecs(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) { toast.error('أدخل كلمة المرور الحالية'); return; }
    if (newPassword.length < 8) { toast.error('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل'); return; }
    if (newPassword !== confirmPassword) { toast.error('تأكيد كلمة المرور غير متطابق'); return; }
    setSavingSecurity(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      toast.success('تم تغيير كلمة المرور بنجاح');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تغيير كلمة المرور');
    } finally {
      setSavingSecurity(false);
    }
  };

  const chipList = (
    items: string[],
    setItems: (v: string[]) => void,
    draft: string,
    setDraft: (v: string) => void,
    placeholder: string
  ) => (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/[0.15] text-orange-700 dark:text-orange-400 rounded-lg text-sm font-medium">
            {item}
            <button
              type="button"
              aria-label={`حذف ${item}`}
              onClick={() => setItems(items.filter((x) => x !== item))}
              className="hover:text-red-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}
        {items.length === 0 && <span className="text-sm text-muted-foreground">لا توجد عناصر مضافة بعد</span>}
      </div>
      <div className="flex gap-2">
        <Input
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const v = draft.trim();
              if (v && !items.includes(v)) setItems([...items, v]);
              setDraft('');
            }
          }}
          className="rounded-lg"
        />
        <Button
          type="button"
          variant="outline"
          className="rounded-lg shrink-0"
          onClick={() => {
            const v = draft.trim();
            if (v && !items.includes(v)) setItems([...items, v]);
            setDraft('');
          }}
        >
          <Plus className="w-4 h-4 ml-1" />
          إضافة
        </Button>
      </div>
    </div>
  );

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <Settings className="w-6 h-6 text-orange-500" />
            الإعدادات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">إدارة حسابك وتفضيلاتك</p>
          <div className="mt-2">
            {!loading && loadError ? (
              <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>
            ) : null}
          </div>
        </div>

        {/* Tabs */}
        {loading ? (
          <FormSkeleton fields={6} />
        ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 rounded-xl h-11 p-1 bg-secondary">
            <TabsTrigger value="profile" className="rounded-lg font-semibold text-xs sm:text-sm">
              الملف الشخصي
            </TabsTrigger>
            <TabsTrigger value="specializations" className="rounded-lg font-semibold text-xs sm:text-sm">
              التخصصات
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-lg font-semibold text-xs sm:text-sm">
              التنبيهات
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg font-semibold text-xs sm:text-sm">
              الأمان
            </TabsTrigger>
          </TabsList>

          {/* Profile */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">صورة البروفايل</h2>
              <AvatarUpload initialUrl={avatarUrl} fallback={fullName.charAt(0) || 'م'} />
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-orange-500" />
                البيانات الشخصية
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الاسم الكامل</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الهاتف</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-lg" dir="ltr" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">البريد الإلكتروني</Label>
                <Input value={email} disabled className="rounded-lg" dir="ltr" />
                <p className="text-xs text-muted-foreground">البريد الإلكتروني لا يمكن تغييره من هنا.</p>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">السيرة الذاتية</Label>
                <Textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="نبذة مختصرة عنك تظهر في ملفك كمدرب"
                  className="px-4 border-border rounded-lg bg-card text-foreground"
                  rows={4}
                />
              </div>

              <Button
                onClick={handleSaveProfile}
                disabled={savingProfile || loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
              >
                {savingProfile ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </Button>
            </div>
          </TabsContent>

          {/* Specializations */}
          <TabsContent value="specializations" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg">التخصصات والشهادات</h2>

              <div className="space-y-2">
                <Label className="text-sm font-medium">التخصصات</Label>
                {chipList(specializations, setSpecializations, newSpecialization, setNewSpecialization, 'أضف تخصصًا (مثال: بناء العضلات)')}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">الشهادات</Label>
                {chipList(certifications, setCertifications, newCertification, setNewCertification, 'أضف شهادة (مثل NASM, PN, ISSA)')}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">سنوات الخبرة</Label>
                  <Input
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    type="number"
                    min={0}
                    className="rounded-lg"
                  />
                </div>
                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30 self-end">
                  <Switch checked={isAcceptingClients} onCheckedChange={setIsAcceptingClients} />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">قبول عملاء جدد</p>
                    <p className="text-xs text-muted-foreground mt-1">إظهار ملفك كمتاح لاستقبال عملاء</p>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSaveSpecs}
                disabled={savingSpecs || loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
              >
                {savingSpecs ? 'جاري الحفظ...' : 'حفظ التخصصات'}
              </Button>
            </div>
          </TabsContent>

          {/* Notifications — real backend preferences (server-gated) */}
          <TabsContent value="notifications" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Bell className="w-5 h-5 text-orange-500" />
                إعدادات التنبيهات
              </h2>
              <p className="text-xs text-muted-foreground">تُحفظ هذه التفضيلات على حسابك في الخادم وتُطبَّق فوراً على الإشعارات الجديدة — إشعارات النظام والدفع تصل دائماً ولا يمكن إيقافها.</p>

              <div className="space-y-3">
                {NOTIF_ITEMS.map((item) => (
                  <div key={item.key} className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                    <Switch
                      checked={prefs[item.key]}
                      disabled={!prefsLoaded}
                      onCheckedChange={(v) => updatePref(item.key, v)}
                    />
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Security */}
          <TabsContent value="security" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                تغيير كلمة المرور
              </h2>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">كلمة المرور الحالية</Label>
                  <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="rounded-lg" />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">كلمة المرور الجديدة</Label>
                  <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="rounded-lg" />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">تأكيد كلمة المرور</Label>
                  <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="rounded-lg" />
                </div>
              </div>

              <Button
                onClick={handleChangePassword}
                disabled={savingSecurity}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
              >
                {savingSecurity ? 'جاري الحفظ...' : 'تغيير كلمة المرور'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
        )}
      </div>
    </CoachLayout>
  );
}
