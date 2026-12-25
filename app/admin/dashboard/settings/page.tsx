'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { FormSkeleton } from '@/components/dashboard/skeletons';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Lock, Database, Bell, Users, CreditCard } from 'lucide-react';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState('general');

  // Deep-link support: this page accepts ?tab=<name> links. (The account
  // menu's «الملف الشخصي» no longer lands here — it opens the admin's own
  // profile page at /admin/dashboard/profile; this is platform settings.)
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab && ['general', 'users', 'payment', 'email', 'security'].includes(tab)) {
      setActiveTab(tab);
    }
  }, []);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Starts empty — values appear only when GET /settings resolves.
  const [general, setGeneral] = useState({
    siteName: '',
    supportEmail: '',
    phone: '',
    address: '',
    workingHours: '',
    description: '',
    maintenanceMode: false,
    socialInstagram: '',
    socialTwitter: '',
    socialWhatsapp: '',
    socialFacebook: '',
    socialYoutube: '',
    socialLinkedin: '',
  });
  // Owner payment numbers (spec item 14) — shown to trainees at checkout.
  const [payNumbers, setPayNumbers] = useState({ vodafone: '', instapay: '', accountName: '' });
  const [savingPay, setSavingPay] = useState(false);

  // Users tab — every switch persists IMMEDIATELY to PlatformSettings and is
  // enforced by the backend (register gate / verification flow / coach gate).
  const [userSettings, setUserSettings] = useState({
    registrationEnabled: true,
    emailVerificationRequired: false,
    coachCreationEnabled: true,
  });

  // Email tab — DB-backed SMTP, read by the mailer on every send.
  const [smtp, setSmtp] = useState({ host: '', port: '587', user: '', pass: '', from: '', passSet: false });
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [testingMail, setTestingMail] = useState(false);

  // Security tab — enforced in auth / prisma layer; activity log viewer below.
  const [security, setSecurity] = useState({
    adminTwoFactor: false,
    activityLogging: false,
    dataEncryption: false,
    sessionLifetimeHours: '',
  });
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [activityLog, setActivityLog] = useState<any[]>([]);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const loadActivityLog = async () => {
    try {
      const data = await api.get<any>('/admin/activity-log');
      setActivityLog(data?.items || []);
    } catch { /* log viewer degrades silently */ }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/settings');
        // Defensive: backend may return an object map OR an array of {key, value} rows.
        const obj: Record<string, any> = {};
        if (Array.isArray(data)) {
          for (const row of data) {
            if (row && typeof row.key === 'string') obj[row.key] = row.value;
          }
        } else if (data && typeof data === 'object') {
          Object.assign(obj, data);
        }
        if (!cancelled) {
          const str = (v: any) => (v === undefined || v === null ? '' : String(v));
          setGeneral({
            siteName: str(obj.siteName ?? obj.platformName ?? obj.name),
            supportEmail: str(obj.supportEmail ?? obj.email ?? obj.contactEmail),
            phone: str(obj.phone ?? obj.contactPhone),
            address: str(obj.address ?? obj.city),
            workingHours: str(obj.workingHours),
            description: str(obj.description ?? obj.platformDescription),
            maintenanceMode: obj.maintenanceMode === true || obj.maintenanceMode === 'true',
            socialInstagram: str(obj.socialInstagram),
            socialTwitter: str(obj.socialTwitter),
            socialWhatsapp: str(obj.socialWhatsapp),
            socialFacebook: str(obj.socialFacebook),
            socialYoutube: str(obj.socialYoutube),
            socialLinkedin: str(obj.socialLinkedin),
          });
          setPayNumbers({
            vodafone: str(obj.payment_vodafone_number),
            instapay: str(obj.payment_instapay_number),
            accountName: str(obj.payment_account_name),
          });
          const bool = (v: any, dflt: boolean) => (v === undefined || v === null ? dflt : v === true || v === 'true');
          setUserSettings({
            registrationEnabled: bool(obj.registrationEnabled, true),
            emailVerificationRequired: bool(obj.emailVerificationRequired, false),
            coachCreationEnabled: bool(obj.coachCreationEnabled, true),
          });
          setSmtp({
            host: str(obj.smtp_host),
            port: str(obj.smtp_port) || '587',
            user: str(obj.smtp_user),
            pass: '',
            from: str(obj.smtp_from),
            passSet: obj.smtp_pass_set === true || obj.smtp_pass_set === 'true',
          });
          setSecurity({
            adminTwoFactor: bool(obj.adminTwoFactor, false),
            activityLogging: bool(obj.activityLogging, false),
            dataEncryption: bool(obj.dataEncryption, false),
            sessionLifetimeHours: str(obj.sessionLifetimeHours),
          });
          setLoaded(true);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    loadActivityLog();
    return () => { cancelled = true; };
  }, []);

  const handleSavePayNumbers = async () => {
    if (!loaded) {
      toast.error('تعذر تحميل الإعدادات من الخادم — لا يمكن الحفظ الآن');
      return;
    }
    setSavingPay(true);
    try {
      await api.put('/settings', {
        payment_vodafone_number: payNumbers.vodafone.trim(),
        payment_instapay_number: payNumbers.instapay.trim(),
        payment_account_name: payNumbers.accountName.trim(),
      });
      toast.success('تم حفظ أرقام الدفع — ستظهر للمتدربين عند الاشتراك');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ أرقام الدفع');
    } finally {
      setSavingPay(false);
    }
  };

  /** Persist ONE setting key immediately (users/security toggles). Reverts
   *  the local state if the server rejects the write. */
  const persistToggle = async (key: string, value: boolean, apply: (v: boolean) => void) => {
    if (!loaded) { toast.error('تعذر تحميل الإعدادات من الخادم — لا يمكن الحفظ الآن'); return; }
    apply(value);
    try {
      await api.put('/settings', { [key]: value });
      toast.success('تم حفظ الإعداد وتفعيله فوراً');
      if (key === 'activityLogging') loadActivityLog();
    } catch (e) {
      apply(!value);
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ الإعداد');
    }
  };

  const handleSaveSmtp = async () => {
    if (!loaded) { toast.error('تعذر تحميل الإعدادات من الخادم — لا يمكن الحفظ الآن'); return; }
    setSavingSmtp(true);
    try {
      await api.put('/settings', {
        smtp_host: smtp.host.trim(),
        smtp_port: Number(smtp.port) || 587,
        smtp_user: smtp.user.trim(),
        smtp_pass: smtp.pass, // empty = keep the stored secret (backend rule)
        smtp_from: smtp.from.trim(),
      });
      toast.success('تم حفظ إعدادات البريد — ستُستخدم في الإرسال التالي مباشرة');
      if (smtp.pass) setSmtp((prev) => ({ ...prev, pass: '', passSet: true }));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ إعدادات البريد');
    } finally {
      setSavingSmtp(false);
    }
  };

  const handleTestEmail = async () => {
    setTestingMail(true);
    try {
      const result = await api.post<any>('/settings/test-email', {});
      if (result?.delivered) {
        toast.success(`تم إرسال بريد تجريبي إلى بريدك (عبر ${result.via === 'settings' ? 'إعدادات SMTP هنا' : result.via})`);
      } else {
        toast.error('لم يُسلَّم البريد — لا توجد إعدادات SMTP صالحة بعد (النظام في وضع التسجيل بالسجل فقط)');
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إرسال البريد التجريبي');
    } finally {
      setTestingMail(false);
    }
  };

  const handleSaveSessionLifetime = async () => {
    if (!loaded) { toast.error('تعذر تحميل الإعدادات من الخادم — لا يمكن الحفظ الآن'); return; }
    setSavingSecurity(true);
    try {
      const hours = security.sessionLifetimeHours === '' ? 0 : Number(security.sessionLifetimeHours);
      await api.put('/settings', { sessionLifetimeHours: Number.isFinite(hours) && hours > 0 ? hours : 0 });
      toast.success('تم حفظ عمر الجلسة — يُطبق على تسجيلات الدخول الجديدة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ عمر الجلسة');
    } finally {
      setSavingSecurity(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.current || passwordForm.next.length < 8) {
      toast.error('أدخل كلمة المرور الحالية وكلمة مرور جديدة من 8 أحرف على الأقل');
      return;
    }
    setSavingPassword(true);
    try {
      await api.post('/auth/change-password', { currentPassword: passwordForm.current, newPassword: passwordForm.next });
      toast.success('تم تغيير كلمة المرور — الجلسات الأخرى ستحتاج تسجيل دخول جديد');
      setPasswordForm({ current: '', next: '' });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تغيير كلمة المرور');
    } finally {
      setSavingPassword(false);
    }
  };

  const ACTION_LABELS: Record<string, string> = {
    'auth.login': 'تسجيل دخول',
    'auth.login.otp': 'دخول برمز تحقق',
    'settings.update': 'تعديل الإعدادات',
    'user.create': 'إنشاء مستخدم',
    'user.update': 'تعديل مستخدم',
    'user.delete': 'حذف مستخدم',
    'payment.confirm': 'تأكيد دفعة',
    'payment.reject': 'رفض دفعة',
  };

  const handleSaveGeneral = async () => {
    if (!loaded) {
      toast.error('تعذر تحميل الإعدادات من الخادم — لا يمكن الحفظ الآن');
      return;
    }
    setSaving(true);
    try {
      await api.put('/settings', {
        siteName: general.siteName,
        platformName: general.siteName,
        supportEmail: general.supportEmail,
        phone: general.phone,
        address: general.address,
        workingHours: general.workingHours,
        description: general.description,
        maintenanceMode: general.maintenanceMode,
        socialInstagram: general.socialInstagram,
        socialTwitter: general.socialTwitter,
        socialWhatsapp: general.socialWhatsapp,
        socialFacebook: general.socialFacebook,
        socialYoutube: general.socialYoutube,
        socialLinkedin: general.socialLinkedin,
      });
      toast.success('تم حفظ الإعدادات بنجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
            <Settings className="w-6 h-6 text-orange-500" />
            إعدادات النظام
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">إدارة إعدادات المنصة الشاملة</p>
          {loadError && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              تعذر تحميل الإعدادات من الخادم — تحقق من الاتصال وحاول مجدداً.
            </div>
          )}
        </div>

        {/* Tabs */}
        {loading ? (
          <FormSkeleton fields={6} />
        ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 rounded-xl h-11 p-1 bg-secondary">
            <TabsTrigger value="general" className="rounded-lg font-semibold text-xs sm:text-sm">
              عام
            </TabsTrigger>
            <TabsTrigger value="users" className="rounded-lg font-semibold text-xs sm:text-sm">
              المستخدمين
            </TabsTrigger>
            <TabsTrigger value="payment" className="rounded-lg font-semibold text-xs sm:text-sm">
              الدفع
            </TabsTrigger>
            <TabsTrigger value="email" className="rounded-lg font-semibold text-xs sm:text-sm">
              البريد
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg font-semibold text-xs sm:text-sm">
              الأمان
            </TabsTrigger>
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">صورة حساب المدير</h2>
              <AvatarUpload fallback="د" />
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg">إعدادات عامة</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">اسم المنصة</Label>
                  <Input value={general.siteName} onChange={(e) => setGeneral({ ...general, siteName: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">عنوان البريد الإلكتروني</Label>
                  <Input value={general.supportEmail} onChange={(e) => setGeneral({ ...general, supportEmail: e.target.value })} className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رقم الهاتف</Label>
                  <Input value={general.phone} onChange={(e) => setGeneral({ ...general, phone: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">العنوان</Label>
                  <Input value={general.address} onChange={(e) => setGeneral({ ...general, address: e.target.value })} placeholder="مثال: الدقهلية، المنصورة" className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">ساعات العمل</Label>
                <Input value={general.workingHours} onChange={(e) => setGeneral({ ...general, workingHours: e.target.value })} placeholder="مثال: الأحد - الجمعة: 9 صباحاً - 10 مساءً" className="rounded-lg" />
                <p className="text-xs text-muted-foreground">تظهر في صفحة «تواصل معنا» — لو فضيتها مش هتظهر هناك خالص.</p>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">وصف المنصة</Label>
                <Textarea
                  value={general.description}
                  onChange={(e) => setGeneral({ ...general, description: e.target.value })}
                  className="px-4 border-border rounded-lg bg-card text-foreground"
                  rows={4}
                />
              </div>

              {/* Social links — rendered as real links on the public contact page;
                  empty networks are simply not shown there (no dead buttons). */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رابط إنستغرام</Label>
                  <Input dir="ltr" value={general.socialInstagram} onChange={(e) => setGeneral({ ...general, socialInstagram: e.target.value })} placeholder="https://instagram.com/…" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رابط تويتر (X)</Label>
                  <Input dir="ltr" value={general.socialTwitter} onChange={(e) => setGeneral({ ...general, socialTwitter: e.target.value })} placeholder="https://x.com/…" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رابط واتساب</Label>
                  <Input dir="ltr" value={general.socialWhatsapp} onChange={(e) => setGeneral({ ...general, socialWhatsapp: e.target.value })} placeholder="https://wa.me/… أو الرقم" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رابط فيسبوك</Label>
                  <Input dir="ltr" value={general.socialFacebook} onChange={(e) => setGeneral({ ...general, socialFacebook: e.target.value })} placeholder="https://facebook.com/…" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رابط يوتيوب</Label>
                  <Input dir="ltr" value={general.socialYoutube} onChange={(e) => setGeneral({ ...general, socialYoutube: e.target.value })} placeholder="https://youtube.com/@…" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رابط لينكدإن</Label>
                  <Input dir="ltr" value={general.socialLinkedin} onChange={(e) => setGeneral({ ...general, socialLinkedin: e.target.value })} placeholder="https://linkedin.com/…" className="rounded-lg" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">أي قناة تسيب رابطها فاضي مش هتظهر في الموقع خالص — لا في الفوتر ولا في صفحة التواصل.</p>

              <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                <Switch checked={general.maintenanceMode} onCheckedChange={(v) => setGeneral({ ...general, maintenanceMode: v })} />
                <div className="flex-1">
                  <p className="font-medium text-foreground">وضع الصيانة</p>
                  <p className="text-xs text-muted-foreground mt-1">عند التفعيل تظهر شاشة صيانة للزوار وتُرفض طلبات المتدربين والمدربين — المدراء فقط يعملون بشكل طبيعي</p>
                </div>
              </div>

              <Button onClick={handleSaveGeneral} disabled={saving || loading || !loaded} className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </Button>
            </div>
          </TabsContent>

          {/* User Management */}
          <TabsContent value="users" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-500" />
                إدارة المستخدمين
              </h2>

              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                  <Switch
                      checked={userSettings.registrationEnabled}
                      onCheckedChange={(v) => persistToggle('registrationEnabled', v, (nv) => setUserSettings((p) => ({ ...p, registrationEnabled: nv })))}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">السماح بتسجيل عملاء جدد</p>
                    <p className="text-xs text-muted-foreground mt-1">عند الإيقاف يُرفض إنشاء أي حساب جديد من صفحة التسجيل العامة فوراً</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                  <Switch
                      checked={userSettings.emailVerificationRequired}
                      onCheckedChange={(v) => persistToggle('emailVerificationRequired', v, (nv) => setUserSettings((p) => ({ ...p, emailVerificationRequired: nv })))}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">طلب تأكيد البريد الإلكتروني</p>
                    <p className="text-xs text-muted-foreground mt-1">عند التفعيل لا يستطيع الحساب الجديد تسجيل الدخول قبل تأكيد بريده من رابط يُرسل إليه — الحسابات الحالية لا تتأثر</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                  <Switch
                      checked={userSettings.coachCreationEnabled}
                      onCheckedChange={(v) => persistToggle('coachCreationEnabled', v, (nv) => setUserSettings((p) => ({ ...p, coachCreationEnabled: nv })))}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">السماح بإضافة مدربين جدد</p>
                    <p className="text-xs text-muted-foreground mt-1">عند الإيقاف لا يمكن إنشاء حسابات مدربين جديدة من لوحة التحكم</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">تُحفظ هذه الإعدادات لحظياً عند التبديل وتُطبق في الخادم مباشرة.</p>
            </div>
          </TabsContent>

          {/* Payment Settings */}
          <TabsContent value="payment" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-orange-500" />
                أرقام استقبال المدفوعات
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                هذه أرقامك أنت (مالك المنصة) — تظهر للمتدرب عند الاشتراك ليحوّل عليها قيمة خطته ثم يرفع صورة الإثبات،
                وأنت تؤكد أو ترفض من صفحة المدفوعات. اترك أي رقم فارغاً لإخفاء وسيلته عن المتدربين.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رقم فودافون كاش</Label>
                  <Input
                    dir="ltr"
                    inputMode="tel"
                    placeholder="01xxxxxxxxx"
                    value={payNumbers.vodafone}
                    onChange={(e) => setPayNumbers({ ...payNumbers, vodafone: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رقم / عنوان إنستا باي</Label>
                  <Input
                    dir="ltr"
                    placeholder="01xxxxxxxxx أو العنوان"
                    value={payNumbers.instapay}
                    onChange={(e) => setPayNumbers({ ...payNumbers, instapay: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">اسم صاحب الحساب</Label>
                <Input
                  placeholder="الاسم اللي هيظهر للمتدرب جنب رقم التحويل عشان يتأكد إنه بيحوّل للشخص الصح"
                  value={payNumbers.accountName}
                  onChange={(e) => setPayNumbers({ ...payNumbers, accountName: e.target.value })}
                  className="rounded-lg"
                />
                <p className="text-xs text-muted-foreground">اختياري — اتركه فارغاً لو مش عايز الاسم يظهر للمتدربين.</p>
              </div>

              <Button
                onClick={handleSavePayNumbers}
                disabled={savingPay || !loaded}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
              >
                {savingPay ? 'جاري الحفظ...' : 'حفظ أرقام الدفع'}
              </Button>
            </div>
          </TabsContent>

          {/* Email Settings */}
          <TabsContent value="email" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Bell className="w-5 h-5 text-orange-500" />
                إعدادات البريد الإلكتروني
              </h2>

              <p className="text-sm text-muted-foreground leading-relaxed">
                تُحفظ هذه الإعدادات في قاعدة البيانات ويقرأها نظام البريد عند كل إرسال (رسائل التأكيد، إعادة تعيين كلمة المرور، إشعارات الحملات).
                كلمة المرور لا تظهر أبداً بعد حفظها — اتركها فارغة للإبقاء على المحفوظة. بدون إعدادات هنا يرجع النظام لمتغيرات بيئة الخادم، وبدونها يعمل في وضع التسجيل بالسجل فقط (لا إرسال فعلي).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">خادم SMTP</Label>
                  <Input dir="ltr" placeholder="smtp.example.com" value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">المنفذ</Label>
                  <Input dir="ltr" type="number" value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: e.target.value })} className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">اسم المستخدم</Label>
                  <Input dir="ltr" value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">كلمة المرور {smtp.passSet && <span className="text-green-600 dark:text-green-400">(محفوظة — اتركها فارغة للإبقاء عليها)</span>}</Label>
                  <Input dir="ltr" type="password" value={smtp.pass} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} placeholder={smtp.passSet ? '••••••••' : ''} className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">اسم وعنوان المُرسل (From)</Label>
                <Input dir="ltr" placeholder="SASS-Coach <no-reply@example.com>" value={smtp.from} onChange={(e) => setSmtp({ ...smtp, from: e.target.value })} className="rounded-lg" />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button onClick={handleSaveSmtp} disabled={savingSmtp || !loaded} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                  {savingSmtp ? 'جاري الحفظ...' : 'حفظ إعدادات البريد'}
                </Button>
                <Button onClick={handleTestEmail} disabled={testingMail} variant="outline" className="flex-1 rounded-lg">
                  {testingMail ? 'جاري الإرسال...' : 'إرسال بريد تجريبي إلى بريدي'}
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                إعدادات الأمان
              </h2>

              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                  <Switch
                      checked={security.adminTwoFactor}
                      onCheckedChange={(v) => persistToggle('adminTwoFactor', v, (nv) => setSecurity((p) => ({ ...p, adminTwoFactor: nv })))}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">مصادقة ثنائية للمدراء</p>
                    <p className="text-xs text-muted-foreground mt-1">عند التفعيل يُطلب من حسابات المدراء رمز تحقق من 6 أرقام يُرسل إلى بريدهم عند كل تسجيل دخول</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                  <Switch
                      checked={security.activityLogging}
                      onCheckedChange={(v) => persistToggle('activityLogging', v, (nv) => setSecurity((p) => ({ ...p, activityLogging: nv })))}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">تسجيل الأنشطة</p>
                    <p className="text-xs text-muted-foreground mt-1">يسجل تسجيلات الدخول وتعديلات الإعدادات وإدارة المستخدمين وتأكيد/رفض المدفوعات — آخر الأنشطة بالأسفل</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30">
                  <Switch
                      checked={security.dataEncryption}
                      onCheckedChange={(v) => persistToggle('dataEncryption', v, (nv) => setSecurity((p) => ({ ...p, dataEncryption: nv })))}
                    />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">تشفير البيانات الصحية</p>
                    <p className="text-xs text-muted-foreground mt-1">يُشفّر الحقول الصحية النصية للمتدربين (أمراض مزمنة، إصابات، عمليات، أدوية، حساسية طعام) بـ AES-256 قبل حفظها في قاعدة البيانات</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">عمر الجلسة (بالساعات)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="0 = الافتراضي (30 يوماً)"
                  value={security.sessionLifetimeHours}
                  onChange={(e) => setSecurity({ ...security, sessionLifetimeHours: e.target.value })}
                  className="rounded-lg"
                />
                <p className="text-xs text-muted-foreground">مدة صلاحية جلسة تسجيل الدخول — تُطبق على تسجيلات الدخول الجديدة فقط.</p>
              </div>

              <Button onClick={handleSaveSessionLifetime} disabled={savingSecurity || !loaded} className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                {savingSecurity ? 'جاري الحفظ...' : 'حفظ عمر الجلسة'}
              </Button>

              {/* Activity log viewer */}
              <div className="border-t border-border pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground flex items-center gap-2">
                    <Database className="w-4 h-4 text-orange-500" />
                    آخر الأنشطة المسجلة
                  </h3>
                  <Button variant="outline" size="sm" className="rounded-lg" onClick={loadActivityLog}>تحديث</Button>
                </div>
                {!security.activityLogging && (
                  <p className="text-xs text-muted-foreground">«تسجيل الأنشطة» متوقف حالياً — فعّله من الأعلى لبدء التسجيل.</p>
                )}
                {activityLog.length === 0 ? (
                  <p className="text-sm text-muted-foreground">لا توجد أنشطة مسجلة بعد.</p>
                ) : (
                  <div className="space-y-1.5 text-sm max-h-64 overflow-y-auto">
                    {activityLog.map((row) => (
                      <div key={row.id} className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-2">
                        <span className="font-medium">{ACTION_LABELS[row.action] || row.action}</span>
                        <span className="text-xs text-muted-foreground">{row.actorName || '—'} · {new Date(row.createdAt).toLocaleString('ar-EG')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Change own password */}
              <div className="border-t border-border pt-5 space-y-4">
                <h3 className="font-bold text-foreground">تغيير كلمة مرور حسابي</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">كلمة المرور الحالية</Label>
                    <Input type="password" value={passwordForm.current} onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })} className="rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">كلمة المرور الجديدة (8 أحرف على الأقل)</Label>
                    <Input type="password" value={passwordForm.next} onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })} className="rounded-lg" />
                  </div>
                </div>
                <Button onClick={handleChangePassword} disabled={savingPassword} variant="outline" className="w-full rounded-lg">
                  {savingPassword ? 'جاري التغيير...' : 'تغيير كلمة المرور'}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
        )}
      </div>
    </AdminLayout>
  );
}
