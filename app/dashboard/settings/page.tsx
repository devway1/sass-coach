'use client';

import { useEffect, useState } from 'react';
import { api, ApiError, tokenStore } from '@/lib/api';
import { toast } from 'sonner';
import { FormSkeleton } from '@/components/dashboard/skeletons';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { TraineeDataForm } from '@/components/dashboard/trainee-data-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Settings, Bell, Lock, Trash2, LogOut, Mail, Phone, MapPin, Heart, Eye, EyeOff } from 'lucide-react';

interface NotifPrefs {
  email: boolean;
  workoutReminders: boolean;
  nutritionReminders: boolean;
  coachMessages: boolean;
  achievements: boolean;
  weeklyReport: boolean;
  offers: boolean;
}

const NOTIF_ITEMS: { key: keyof NotifPrefs; label: string; description: string }[] = [
  { key: 'email', label: 'إشعارات البريد الإلكتروني', description: 'نسخة بريدية من إشعارات العروض والأخبار (الإشعارات المهمة كالدفع تصل دائماً داخل المنصة)' },
  { key: 'workoutReminders', label: 'تذكيرات التدريب', description: 'تنبيهات متعلقة ببرنامجك التدريبي ومتابعات مدربك الأسبوعية' },
  { key: 'nutritionReminders', label: 'تذكيرات التغذية', description: 'تنبيهات متعلقة بخطتك الغذائية ووجباتك' },
  { key: 'coachMessages', label: 'رسائل المدرب', description: 'إخطارات عند استقبال رسائل أو ردود من مدربك — إيقافها يوقف إشعارات الرسائل فقط، والرسائل نفسها تصلك عادي' },
  { key: 'achievements', label: 'الإنجازات', description: 'تنبيهات عند حصولك على إنجاز جديد' },
  { key: 'weeklyReport', label: 'التقرير الأسبوعي', description: 'ملخص أسبوعي لتقدمك' },
  { key: 'offers', label: 'العروض والأخبار', description: 'العروض الخاصة وأخبار المنصة من الإدارة — إيقافها يستبعدك من حملات الإدارة' },
];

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

  // Notification toggles are REAL backend preferences now
  // (GET/PATCH /auth/me/notification-prefs) — each one gates the matching
  // notification category on the server. No localStorage anymore.
  const [notifications, setNotifications] = useState<NotifPrefs>({
    email: true,
    workoutReminders: true,
    nutritionReminders: true,
    coachMessages: true,
    achievements: true,
    weeklyReport: true,
    offers: true,
  });
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [prefsSaving, setPrefsSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const prefs = await api.get<NotifPrefs>('/auth/me/notification-prefs');
        setNotifications((prev) => ({ ...prev, ...prefs }));
        setPrefsLoaded(true);
      } catch { /* defaults shown; saving will surface errors */ }
    })();
  }, []);

  const handleNotificationChange = async (key: keyof NotifPrefs, value: boolean) => {
    const prev = notifications;
    const next = { ...notifications, [key]: value };
    setNotifications(next);
    setPrefsSaving(true);
    try {
      const saved = await api.patch<NotifPrefs>('/auth/me/notification-prefs', { [key]: value });
      setNotifications((cur) => ({ ...cur, ...saved }));
      toast.success('تم حفظ تفضيلات التنبيهات');
    } catch (e) {
      setNotifications(prev);
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ التفضيلات');
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleProfileChange = (field: string, value: string | number) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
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
        {/* Sticky header + tabs (spec item 4): title and tab bar stay fixed
            at the top while the long forms scroll underneath. */}
        <div className="sticky top-16 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-4 pb-3 bg-secondary/30 backdrop-blur-sm">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Settings className="w-6 h-6 text-orange-500" />
              الإعدادات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">إدارة حسابك وتفضيلاتك</p>
            {loadError && !loading && (
              <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
                <span>تعذر تحميل بيانات حسابك من الخادم — الحقول فارغة حتى ينجح التحميل</span>
                <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg" onClick={() => setReloadKey((k) => k + 1)}>
                  إعادة المحاولة
                </Button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <FormSkeleton fields={6} />
        ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sticky top-[8.5rem] z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 pb-2 bg-secondary/30 backdrop-blur-sm">
            <TabsList className="grid w-full grid-cols-4 rounded-xl h-11 p-1 bg-secondary">
              <TabsTrigger value="profile" className="rounded-lg font-semibold text-xs sm:text-sm">
                الملف الشخصي
              </TabsTrigger>
              <TabsTrigger value="notifications" className="rounded-lg font-semibold text-xs sm:text-sm">
                التنبيهات
              </TabsTrigger>
              <TabsTrigger value="health" className="rounded-lg font-semibold text-xs sm:text-sm">
                بيانات التغذية والجيم
              </TabsTrigger>
              <TabsTrigger value="security" className="rounded-lg font-semibold text-xs sm:text-sm">
                الأمان
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">صورة البروفايل</h2>
              <AvatarUpload initialUrl={avatarUrl} fallback={(profile.firstName || '؟').slice(0, 1)} />
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-foreground mb-4">البيانات الشخصية</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-sm font-medium">الاسم الأول</Label>
                  <Input id="firstName" value={profile.firstName} onChange={(e) => handleProfileChange('firstName', e.target.value)} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-sm font-medium">الاسم الأخير</Label>
                  <Input id="lastName" value={profile.lastName} onChange={(e) => handleProfileChange('lastName', e.target.value)} className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    البريد الإلكتروني
                  </Label>
                  <Input id="email" type="email" value={profile.email} disabled title="البريد الإلكتروني لا يمكن تغييره من هنا" className="rounded-lg opacity-70" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    رقم الهاتف
                  </Label>
                  <Input id="phone" value={profile.phone} onChange={(e) => handleProfileChange('phone', e.target.value)} className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age" className="text-sm font-medium flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    العمر
                  </Label>
                  <Input id="age" type="number" value={profile.age} onChange={(e) => handleProfileChange('age', e.target.value)} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country" className="text-sm font-medium">الدولة</Label>
                  <Input id="country" value={profile.country} onChange={(e) => handleProfileChange('country', e.target.value)} className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="city" className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  المدينة
                </Label>
                <Input id="city" value={profile.city} onChange={(e) => handleProfileChange('city', e.target.value)} className="rounded-lg" />
              </div>

              <Button onClick={handleSaveProfile} disabled={saving} className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-lg mt-4">
                {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </Button>
            </div>
          </TabsContent>

          {/* Notifications Tab — real backend preferences */}
          <TabsContent value="notifications" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-bold text-foreground mb-2 flex items-center gap-2">
                <Bell className="w-5 h-5 text-orange-500" />
                إعدادات التنبيهات
              </h2>
              <p className="text-xs text-muted-foreground mb-6">
                تُحفظ هذه التفضيلات في حسابك على الخادم وتُطبق فعلياً على الإشعارات التي تصلك.
                إشعارات الدفع وتفعيل الاشتراك تصل دائماً لأنها معلومات أساسية عن حسابك.
                {!prefsLoaded && ' (جاري تحميل تفضيلاتك المحفوظة...)'}
              </p>

              {NOTIF_ITEMS.map((item) => (
                <div key={item.key} className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <Switch
                      checked={notifications[item.key]}
                      disabled={prefsSaving}
                      onCheckedChange={(value) => handleNotificationChange(item.key, value)}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Nutrition & gym data Tab */}
          <TabsContent value="health" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">بيانات التغذية والجيم</h2>
              <TraineeDataForm />
            </div>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                تغيير كلمة المرور
              </h2>

              <div className="space-y-2">
                <Label htmlFor="currentPassword" className="text-sm font-medium">كلمة المرور الحالية</Label>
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
                <Label htmlFor="newPassword" className="text-sm font-medium">كلمة المرور الجديدة</Label>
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
                <Label htmlFor="confirmPassword" className="text-sm font-medium">تأكيد كلمة المرور</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="أعد إدخال كلمة المرور الجديدة"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  className="rounded-lg"
                />
              </div>

              <Button onClick={handleChangePassword} disabled={changingPassword} className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-lg mt-4">
                {changingPassword ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
              </Button>
            </div>

            <Separator />

            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-foreground mb-4">إجراءات الحساب</h2>

              <Button onClick={handleLogout} variant="outline" className="w-full rounded-lg border-border hover:bg-secondary/50">
                <LogOut className="w-4 h-4 ml-2" />
                تسجيل الخروج من الجهاز الحالي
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
                حذف الحساب يتم بطلب للإدارة — تواصل معنا وسيتم تنفيذه بعد التأكد من هويتك.
              </p>
            </div>
          </TabsContent>
        </Tabs>
        )}
      </div>

      {/* Delete Account Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">حذف الحساب</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              حذف الحساب لا يتم تلقائياً من هنا. لو متأكد، تواصل مع إدارة المنصة وسيتم حذف حسابك وبياناتك بعد التأكد من هويتك.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel className="rounded-lg">إغلاق</AlertDialogCancel>
            <AlertDialogAction className="rounded-lg" onClick={() => { window.location.href = '/contact'; }}>
              التواصل مع الإدارة
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
