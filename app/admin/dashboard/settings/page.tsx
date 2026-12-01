'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Lock, Database, Bell, Users, CreditCard } from 'lucide-react';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Starts empty — values appear only when GET /settings resolves.
  const [general, setGeneral] = useState({
    siteName: '',
    supportEmail: '',
    phone: '',
    city: '',
    description: '',
    maintenanceMode: false,
  });
  // Owner payment numbers (spec item 14) — shown to trainees at checkout.
  const [payNumbers, setPayNumbers] = useState({ vodafone: '', instapay: '' });
  const [savingPay, setSavingPay] = useState(false);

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
            city: str(obj.city),
            description: str(obj.description ?? obj.platformDescription),
            maintenanceMode: obj.maintenanceMode === true || obj.maintenanceMode === 'true',
          });
          setPayNumbers({
            vodafone: str(obj.payment_vodafone_number),
            instapay: str(obj.payment_instapay_number),
          });
          setLoaded(true);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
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
      });
      toast.success('تم حفظ أرقام الدفع — ستظهر للمتدربين عند الاشتراك');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ أرقام الدفع');
    } finally {
      setSavingPay(false);
    }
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
        city: general.city,
        description: general.description,
        maintenanceMode: general.maintenanceMode,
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
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Settings className="w-6 h-6 text-orange-500" />
            إعدادات النظام
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">إدارة إعدادات المنصة الشاملة</p>
          {loading && <div className="mt-2"><LoadingNote /></div>}
          {loadError && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
              تعذر تحميل الإعدادات من الخادم — تحقق من الاتصال وحاول مجدداً.
            </div>
          )}
        </div>

        {/* Tabs */}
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
                  <Label className="text-sm font-medium">المدينة</Label>
                  <Input value={general.city} onChange={(e) => setGeneral({ ...general, city: e.target.value })} className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">وصف المنصة</Label>
                <textarea
                  value={general.description}
                  onChange={(e) => setGeneral({ ...general, description: e.target.value })}
                  className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  rows={4}
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                <div>
                  <p className="font-medium text-foreground">وضع الصيانة</p>
                  <p className="text-xs text-muted-foreground mt-1">قم بتعطيل المنصة مؤقتاً للصيانة</p>
                </div>
                <Switch checked={general.maintenanceMode} onCheckedChange={(v) => setGeneral({ ...general, maintenanceMode: v })} />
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
                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">السماح بتسجيل عملاء جدد</p>
                    <p className="text-xs text-muted-foreground mt-1">السماح للمستخدمين بإنشاء حسابات جديدة</p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">طلب تأكيد البريد الإلكتروني</p>
                    <p className="text-xs text-muted-foreground mt-1">إجبار تأكيد البريد عند التسجيل</p>
                  </div>
                  <Switch />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">السماح بإضافة مدربين جدد</p>
                    <p className="text-xs text-muted-foreground mt-1">السماح للمدربين بالانضمام للمنصة</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">خادم SMTP</Label>
                  <Input placeholder="smtp.example.com" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">المنفذ</Label>
                  <Input defaultValue="587" className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">اسم المستخدم</Label>
                  <Input className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">كلمة المرور</Label>
                  <Input type="password" className="rounded-lg" />
                </div>
              </div>

              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                حفظ إعدادات البريد
              </Button>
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
                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">مصادقة ثنائية</p>
                    <p className="text-xs text-muted-foreground mt-1">فعّل المصادقة الثنائية للمدراء</p>
                  </div>
                  <Switch />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">تسجيل الأنشطة</p>
                    <p className="text-xs text-muted-foreground mt-1">تسجيل جميع أنشطة النظام</p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">تشفير البيانات</p>
                    <p className="text-xs text-muted-foreground mt-1">تشفير جميع بيانات المستخدمين</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">عمر الجلسة (بالساعات)</Label>
                <Input defaultValue="24" type="number" className="rounded-lg" />
              </div>

              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                حفظ إعدادات الأمان
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
