'use client';

import { useEffect, useState } from 'react';
import { api, ApiError, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { Settings, User, Bell, Lock, Trash2, LogOut, Mail, Phone, MapPin, Heart, Eye, EyeOff } from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [fromApi, setFromApi] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  // Profile Form State — starts EMPTY; filled only from GET /auth/me.
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    age: '',
    city: '',
    country: '',
  });

  // Notification & privacy toggles are local client preferences (no backend
  // endpoint exists for them) — persisted in localStorage on this device.
  const NOTIF_KEY = 'sass_notif_prefs';
  const PRIV_KEY = 'sass_privacy_prefs';
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    trainingReminders: true,
    nutritionReminders: true,
    coachMessages: true,
    achievements: true,
    weeklyReport: true,
    promotions: false,
  });

  // Privacy Settings
  const [privacy, setPrivacy] = useState({
    profilePublic: false,
    showProgress: true,
    showAchievements: true,
    showWeight: false,
  });

  useEffect(() => {
    try {
      const n = localStorage.getItem(NOTIF_KEY);
      if (n) setNotifications((prev) => ({ ...prev, ...JSON.parse(n) }));
      const p = localStorage.getItem(PRIV_KEY);
      if (p) setPrivacy((prev) => ({ ...prev, ...JSON.parse(p) }));
    } catch { /* storage unavailable — defaults stay */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProfileChange = (field: string, value: string | number) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleNotificationChange = (setting: string, value: boolean) => {
    setNotifications((prev) => {
      const next = { ...prev, [setting]: value };
      try { localStorage.setItem(NOTIF_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const handlePrivacyChange = (setting: string, value: boolean) => {
    setPrivacy((prev) => {
      const next = { ...prev, [setting]: value };
      try { localStorage.setItem(PRIV_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); setLoadError(true); return; }
      setLoadError(false);
      try {
        const me = await api.get<any>('/auth/me');
        const user = me?.user || me;
        const tp = me?.traineeProfile || me?.profile || user?.traineeProfile || {};
        if (!cancelled && user) {
          setAvatarUrl(user.avatarUrl || undefined);
          const parts = String(user.fullName || '').trim().split(/\s+/);
          setProfile({
            firstName: parts[0] || '',
            lastName: parts.slice(1).join(' ') || '',
            email: user.email || '',
            phone: user.phone || '',
            age: typeof tp.age === 'number' ? String(tp.age) : '',
            city: tp.city || '',
            country: tp.country || '',
          });
          setFromApi(true);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const handleSaveProfile = async () => {
    if (!tokenStore.access) {
      toast.error('سجّل الدخول أولاً لحفظ بيانات حقيقية');
      return;
    }
    if (!fromApi) {
      toast.error('لم يتم تحميل بياناتك من الخادم بعد — تحقق من الاتصال وحاول مجدداً قبل الحفظ');
      return;
    }
    const fullName = `${profile.firstName} ${profile.lastName}`.trim();
    if (fullName.length < 2) { toast.error('أدخل الاسم الكامل'); return; }
    setSaving(true);
    try {
      await api.patch('/auth/me', {
        fullName,
        phone: profile.phone || undefined,
        age: Number.isFinite(Number(profile.age)) && Number(profile.age) > 0 ? Number(profile.age) : undefined,
        city: profile.city || undefined,
        country: profile.country || undefined,
      });
      setFromApi(true);
      toast.success('تم حفظ التغييرات بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ التغييرات');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!tokenStore.access) {
      toast.error('سجّل الدخول أولاً لتغيير كلمة المرور');
      return;
    }
    if (!passwordForm.current) { toast.error('أدخل كلمة المرور الحالية'); return; }
    if (passwordForm.next.length < 8) { toast.error('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل'); return; }
    if (passwordForm.next !== passwordForm.confirm) { toast.error('تأكيد كلمة المرور غير متطابق'); return; }
    setChangingPassword(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwordForm.current,
        newPassword: passwordForm.next,
      });
      setPasswordForm({ current: '', next: '', confirm: '' });
      toast.success('تم تحديث كلمة المرور بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تغيير كلمة المرور');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    tokenStore.clear();
    toast.success('تم تسجيل الخروج');
    window.location.href = '/auth/login';
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Settings className="w-6 h-6 text-orange-500" />
            الإعدادات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">إدارة حسابك وتفضيلاتك</p>
          {loading && <div className="mt-2"><LoadingNote /></div>}
          {loadError && !loading && (
            <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
              <span>تعذر تحميل بيانات حسابك من الخادم — الحقول فارغة حتى ينجح التحميل</span>
              <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg" onClick={() => setReloadKey((k) => k + 1)}>
                إعادة المحاولة
              </Button>
            </div>
          )}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 rounded-xl h-11 p-1 bg-secondary">
            <TabsTrigger value="profile" className="rounded-lg font-semibold text-xs sm:text-sm">
              الملف الشخصي
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-lg font-semibold text-xs sm:text-sm">
              التنبيهات
            </TabsTrigger>
            <TabsTrigger value="privacy" className="rounded-lg font-semibold text-xs sm:text-sm">
              الخصوصية
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg font-semibold text-xs sm:text-sm">
              الأمان
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            {/* Profile Picture */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">صورة البروفايل</h2>
              <AvatarUpload initialUrl={avatarUrl} fallback={(profile.firstName || '؟').slice(0, 1)} />
            </div>

            {/* Personal Information */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-foreground mb-4">البيانات الشخصية</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-sm font-medium">
                    الاسم الأول
                  </Label>
                  <Input
                    id="firstName"
                    value={profile.firstName}
                    onChange={(e) => handleProfileChange('firstName', e.target.value)}
                    className="rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-sm font-medium">
                    الاسم الأخير
                  </Label>
                  <Input
                    id="lastName"
                    value={profile.lastName}
                    onChange={(e) => handleProfileChange('lastName', e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    البريد الإلكتروني
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    disabled
                    title="البريد الإلكتروني لا يمكن تغييره من هنا"
                    className="rounded-lg opacity-70"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    رقم الهاتف
                  </Label>
                  <Input
                    id="phone"
                    value={profile.phone}
                    onChange={(e) => handleProfileChange('phone', e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age" className="text-sm font-medium flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    العمر
                  </Label>
                  <Input
                    id="age"
                    type="number"
                    value={profile.age}
                    onChange={(e) => handleProfileChange('age', e.target.value)}
                    className="rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="text-sm font-medium">
                    الدولة
                  </Label>
                  <Input
                    id="country"
                    value={profile.country}
                    onChange={(e) => handleProfileChange('country', e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="city" className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  المدينة
                </Label>
                <Input
                  id="city"
                  value={profile.city}
                  onChange={(e) => handleProfileChange('city', e.target.value)}
                  className="rounded-lg"
                />
              </div>

              <Button
                onClick={handleSaveProfile}
                disabled={saving}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg mt-4"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </Button>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-bold text-foreground mb-2 flex items-center gap-2">
                <Bell className="w-5 h-5 text-orange-500" />
                إعدادات التنبيهات
              </h2>
              <p className="text-xs text-muted-foreground mb-6">تُحفظ هذه التفضيلات على هذا الجهاز فقط</p>

              {[
                {
                  key: 'emailNotifications',
                  label: 'تفعيل إشعارات البريد الإلكتروني',
                  description: 'استقبل إشعارات عبر بريدك الإلكتروني',
                },
                {
                  key: 'trainingReminders',
                  label: 'تذكيرات التدريب',
                  description: 'تنبيهات قبل بدء جلسات التدريب',
                },
                {
                  key: 'nutritionReminders',
                  label: 'تذكيرات التغذية',
                  description: 'تنبيهات وقت الوجبات',
                },
                {
                  key: 'coachMessages',
                  label: 'رسائل المدرب',
                  description: 'إخطارات عند استقبال رسائل من مدربك',
                },
                {
                  key: 'achievements',
                  label: 'الإنجازات والإنجازات',
                  description: 'تنبيهات عند فتح إنجازات جديدة',
                },
                {
                  key: 'weeklyReport',
                  label: 'التقرير الأسبوعي',
                  description: 'ملخص أسبوعي لتقدمك',
                },
                {
                  key: 'promotions',
                  label: 'العروض والأخبار',
                  description: 'استقبل العروض الخاصة والأخبار',
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                  </div>
                  <Switch
                    checked={notifications[item.key as keyof typeof notifications]}
                    onCheckedChange={(value) =>
                      handleNotificationChange(item.key, value)
                    }
                  />
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Privacy Tab */}
          <TabsContent value="privacy" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-bold text-foreground mb-2">إعدادات الخصوصية</h2>
              <p className="text-xs text-muted-foreground mb-6">تُحفظ هذه التفضيلات على هذا الجهاز فقط</p>

              {[
                {
                  key: 'profilePublic',
                  label: 'جعل البروفايل عام',
                  description: 'اسمح للآخرين برؤية ملفك الشخصي',
                },
                {
                  key: 'showProgress',
                  label: 'عرض التقدم',
                  description: 'دع الآخرين يرون تقدمك',
                },
                {
                  key: 'showAchievements',
                  label: 'عرض الإنجازات',
                  description: 'دع الآخرين يرون إنجازاتك',
                },
                {
                  key: 'showWeight',
                  label: 'عرض الوزن الحالي',
                  description: 'اسمح للآخرين برؤية وزنك الحالي',
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                  </div>
                  <Switch
                    checked={privacy[item.key as keyof typeof privacy]}
                    onCheckedChange={(value) =>
                      handlePrivacyChange(item.key, value)
                    }
                  />
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6 mt-6">
            {/* Change Password */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                تغيير كلمة المرور
              </h2>

              <div className="space-y-2">
                <Label htmlFor="currentPassword" className="text-sm font-medium">
                  كلمة المرور الحالية
                </Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="أدخل كلمة المرور الحالية"
                    value={passwordForm.current}
                    onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                    className="rounded-lg pr-10"
                  />
                  <button
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-sm font-medium">
                  كلمة المرور الجديدة
                </Label>
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="أدخل كلمة مرور جديدة (8 أحرف على الأقل)"
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                  className="rounded-lg"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium">
                  تأكيد كلمة المرور
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="أعد إدخال كلمة المرور الجديدة"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  className="rounded-lg"
                />
              </div>

              <Button
                onClick={handleChangePassword}
                disabled={changingPassword}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg mt-4"
              >
                {changingPassword ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
              </Button>
            </div>

            <Separator />

            {/* Account Actions */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-foreground mb-4">إجراءات الحساب</h2>

              <Button
                onClick={handleLogout}
                variant="outline"
                className="w-full rounded-lg border-border hover:bg-secondary/50"
              >
                <LogOut className="w-4 h-4 ml-2" />
                تسجيل الخروج من الجهاز الحالي
              </Button>

              <Button
                variant="outline"
                className="w-full rounded-lg border-border hover:bg-secondary/50"
              >
                تسجيل الخروج من جميع الأجهزة
              </Button>

              <Separator className="my-4" />

              <Button
                onClick={() => setShowConfirmDialog(true)}
                variant="outline"
                className="w-full rounded-lg border-destructive text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4 ml-2" />
                حذف الحساب
              </Button>

              <p className="text-xs text-muted-foreground">
                لا يمكن التراجع عن حذف الحساب. سيتم حذف جميع بيانات حسابك بشكل دائم.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Account Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">حذف الحساب</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              هل أنت متأكد من رغبتك في حذف حسابك؟ هذا الإجراء لا يمكن التراجع عنه وسيؤدي إلى فقدان جميع بيانات حسابك.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 my-4">
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <p className="text-sm font-medium text-destructive">
                تحذير: جميع بيانات حسابك ستُحذف نهائياً
              </p>
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel className="rounded-lg">إلغاء</AlertDialogCancel>
            <AlertDialogAction className="rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف الحساب
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
