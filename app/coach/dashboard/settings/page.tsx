'use client';

import { useState } from 'react';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { AvatarUpload } from '@/components/dashboard/avatar-upload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, User, Bell, Lock, DollarSign } from 'lucide-react';

export default function CoachSettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Settings className="w-6 h-6 text-orange-500" />
            الإعدادات
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">إدارة حسابك وتفضيلاتك</p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 rounded-xl h-11 p-1 bg-secondary">
            <TabsTrigger value="profile" className="rounded-lg font-semibold text-xs sm:text-sm">
              الملف الشخصي
            </TabsTrigger>
            <TabsTrigger value="specializations" className="rounded-lg font-semibold text-xs sm:text-sm">
              التخصصات
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-lg font-semibold text-xs sm:text-sm">
              التنبيهات
            </TabsTrigger>
            <TabsTrigger value="payment" className="rounded-lg font-semibold text-xs sm:text-sm">
              الدفع
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg font-semibold text-xs sm:text-sm">
              الأمان
            </TabsTrigger>
          </TabsList>

          {/* Profile */}
          <TabsContent value="profile" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="font-bold text-foreground mb-4">صورة البروفايل</h2>
              <AvatarUpload fallback="م" />
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-orange-500" />
                البيانات الشخصية
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الاسم الأول</Label>
                  <Input defaultValue="أحمد" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الاسم الأخير</Label>
                  <Input defaultValue="محمد" className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">البريد الإلكتروني</Label>
                  <Input defaultValue="ahmed@coach.com" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الهاتف</Label>
                  <Input defaultValue="+966501234567" className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">السيرة الذاتية</Label>
                <textarea
                  defaultValue="مدرب لياقة بدنية متخصص في بناء العضلات وفقدان الوزن"
                  className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  rows={4}
                />
              </div>

              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                حفظ التغييرات
              </Button>
            </div>
          </TabsContent>

          {/* Specializations */}
          <TabsContent value="specializations" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg">التخصصات والشهادات</h2>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">التخصصات (اختر أو أضف)</Label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <button className="px-3 py-2 bg-orange-500/20 text-orange-700 dark:text-orange-400 rounded-lg text-sm font-medium hover:bg-orange-500/30 transition-colors">
                      ✓ بناء العضلات
                    </button>
                    <button className="px-3 py-2 bg-orange-500/20 text-orange-700 dark:text-orange-400 rounded-lg text-sm font-medium hover:bg-orange-500/30 transition-colors">
                      ✓ فقدان الوزن
                    </button>
                    <button className="px-3 py-2 bg-secondary hover:bg-secondary/80 text-foreground rounded-lg text-sm font-medium transition-colors">
                      + إضافة تخصص
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">الشهادات</Label>
                  <div className="space-y-2">
                    <Input placeholder="أضف شهادة (مثل NASM, PN, ISSA)" className="rounded-lg" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">سنوات الخبرة</Label>
                  <Input defaultValue="5" type="number" className="rounded-lg" />
                </div>
              </div>

              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                حفظ التخصصات
              </Button>
            </div>
          </TabsContent>

          {/* Notifications */}
          <TabsContent value="notifications" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Bell className="w-5 h-5 text-orange-500" />
                إعدادات التنبيهات
              </h2>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">رسائل العملاء</p>
                    <p className="text-xs text-muted-foreground mt-1">إخطارات عند استقبال رسائل</p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">تقارير الأسبوع</p>
                    <p className="text-xs text-muted-foreground mt-1">ملخص أسبوعي لأداء عملائك</p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">التقييمات الجديدة</p>
                    <p className="text-xs text-muted-foreground mt-1">إخطار عند استقبال تقييم</p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">الدفعات المتاحة</p>
                    <p className="text-xs text-muted-foreground mt-1">إخطار عند توفر دفعة جديدة</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Payment */}
          <TabsContent value="payment" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-orange-500" />
                بيانات الدفع
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">اسم البنك</Label>
                  <Input defaultValue="البنك الأهلي" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">رقم الحساب</Label>
                  <Input defaultValue="****5678" type="password" className="rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">الرقم الدولي للبنك</Label>
                  <Input placeholder="IBAN" className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">كود SWIFT</Label>
                  <Input placeholder="SWIFT Code" className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">اسم صاحب الحساب</Label>
                <Input defaultValue="أحمد محمد" className="rounded-lg" />
              </div>

              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                حفظ بيانات الدفع
              </Button>
            </div>
          </TabsContent>

          {/* Security */}
          <TabsContent value="security" className="space-y-6 mt-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-bold text-foreground text-lg flex items-center gap-2">
                <Lock className="w-5 h-5 text-orange-500" />
                الأمان
              </h2>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">كلمة المرور الحالية</Label>
                  <Input type="password" className="rounded-lg" />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">كلمة المرور الجديدة</Label>
                  <Input type="password" className="rounded-lg" />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">تأكيد كلمة المرور</Label>
                  <Input type="password" className="rounded-lg" />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="font-medium text-foreground">مصادقة ثنائية</p>
                    <p className="text-xs text-muted-foreground mt-1">أمان إضافي لحسابك</p>
                  </div>
                  <Switch />
                </div>
              </div>

              <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                حفظ إعدادات الأمان
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </CoachLayout>
  );
}
