'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Check } from 'lucide-react';
import { MoreVertical, Plus, Box } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type PackageRow = {
  id: string;
  name: string;
  price: number;
  currency: string;
  duration: number;
  description: string;
  features: string[];
  isPopular: boolean;
  isActive: boolean;
};

function mapPackage(pkg: any): PackageRow {
  return {
    id: pkg.id,
    name: pkg.name,
    price: pkg.price,
    currency: pkg.currency === 'SAR' || !pkg.currency ? 'ر.س' : pkg.currency,
    duration: pkg.durationMonths ?? 1,
    description: pkg.description || '',
    features: Array.isArray(pkg.features) ? pkg.features : [],
    isPopular: !!pkg.isPopular,
    isActive: !!pkg.isActive,
  };
}

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PackageRow | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    duration: '1',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any[]>('/packages/all');
        if (!cancelled && Array.isArray(data)) {
          setPackages(data.map(mapPackage));
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /** Weekly follow-up rides as a reserved marker inside features[] — toggling
   *  it here decides whether subscribers may record weekly check-ins. */
  const handleToggleWeeklyFollowUp = async (pkg: PackageRow) => {
    const has = pkg.features.includes('weeklyFollowUp');
    const features = has
      ? pkg.features.filter((f) => f !== 'weeklyFollowUp')
      : [...pkg.features, 'weeklyFollowUp'];
    try {
      await api.patch(`/packages/${pkg.id}`, { features });
      toast.success(has ? 'تم إيقاف المتابعة الأسبوعية لهذه الباقة' : 'تم تفعيل المتابعة الأسبوعية لهذه الباقة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الباقة');
      return;
    }
    setPackages((prev) => prev.map((x) => (x.id === pkg.id ? { ...x, features } : x)));
  };

  const handleToggleActive = async (pkg: PackageRow) => {
    try {
      await api.patch(`/packages/${pkg.id}`, { isActive: !pkg.isActive });
      toast.success(pkg.isActive ? 'تم تعطيل الباقة' : 'تم تفعيل الباقة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الباقة');
      return;
    }
    setPackages((prev) => prev.map((x) => (x.id === pkg.id ? { ...x, isActive: !x.isActive } : x)));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/packages/${deleteTarget.id}`);
      toast.success('تم حذف الباقة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الباقة');
      setDeleteTarget(null);
      return;
    }
    setPackages((prev) => prev.filter((x) => x.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleAddPackage = async () => {
    try {
      const createdPkg = await api.post<any>('/packages', {
        name: formData.name,
        price: Number(formData.price) || 0,
        durationMonths: Number(formData.duration) || 1,
        features: [],
      });
      setPackages((prev) => [...prev, mapPackage(createdPkg)]);
      toast.success('تم إنشاء الباقة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء الباقة');
      return;
    }
    setFormData({ name: '', price: '', duration: '1' });
    setIsDialogOpen(false);
  };
  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Box className="w-6 h-6 text-orange-500" />
              إدارة الباقات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد الباقات: {packages.length}</p>
            {loading && <div className="mt-2"><LoadingNote /></div>}
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                إضافة باقة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>إضافة باقة جديدة</DialogTitle>
                <DialogDescription>
                  قم بملء البيانات أدناه لإضافة باقة جديدة
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pkg-name" className="text-sm font-medium">اسم الباقة</Label>
                  <Input
                    id="pkg-name"
                    placeholder="مثال: الباقة الاحترافية"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pkg-price" className="text-sm font-medium">السعر (ر.س)</Label>
                  <Input
                    id="pkg-price"
                    type="number"
                    placeholder="أدخل السعر"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pkg-duration" className="text-sm font-medium">مدة الاشتراك (أشهر)</Label>
                  <Input
                    id="pkg-duration"
                    type="number"
                    placeholder="مثال: 1"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddPackage}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                  >
                    إضافة الباقة
                  </Button>
                  <Button
                    onClick={() => setIsDialogOpen(false)}
                    variant="outline"
                    className="flex-1 rounded-lg"
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            تعذر تحميل الباقات من الخادم — تحقق من الاتصال وحاول مجدداً.
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الباقات</p>
            <p className="text-2xl font-black text-foreground">{packages.length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">الباقات المفعّلة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">
              {packages.filter((p) => p.isActive).length}
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">متوسط السعر</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">
              {packages.length > 0
                ? `${Math.round(packages.reduce((sum, p) => sum + p.price, 0) / packages.length).toLocaleString('ar-EG-u-nu-latn')} ر.س`
                : '—'}
            </p>
          </div>
        </div>

        {/* Packages Grid */}
        {packages.length === 0 && (
          <div className="bg-card border border-border rounded-2xl px-6 py-10 text-center text-muted-foreground">
            {loading ? 'جاري تحميل البيانات...' : loadError ? 'تعذر تحميل البيانات من الخادم' : 'لا توجد باقات لعرضها'}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg) => (
            <div key={pkg.id} className="relative bg-card border border-border rounded-2xl p-6 overflow-hidden">
              {/* Popular Badge */}
              {pkg.isPopular && (
                <div className="absolute top-0 right-0 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-1 text-xs font-bold rounded-bl-lg">
                  الأكثر شهرة
                </div>
              )}

              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-black text-lg text-foreground">{pkg.name}</h3>
                  <p className="text-sm text-muted-foreground">{pkg.description}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="rounded-lg">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem>تعديل</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>عرض الاشتراكات</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleToggleActive(pkg)}>
                      {pkg.isActive ? 'تعطيل الباقة' : 'تفعيل الباقة'}
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(pkg)}>حذف</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Price */}
              <div className="mb-4 pb-4 border-b border-border">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-foreground">{pkg.price}</span>
                  <span className="text-muted-foreground">{pkg.currency}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">لمدة {pkg.duration} {pkg.duration === 1 ? 'شهر' : 'أشهر'}</p>
              </div>

              {/* Features (the weeklyFollowUp marker is a flag, not a bullet) */}
              <div className="mb-4 space-y-2">
                {pkg.features.filter((f) => f !== 'weeklyFollowUp').map((feature, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                    <span className="text-foreground">{feature}</span>
                  </div>
                ))}
              </div>

              {/* Weekly follow-up toggle */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 mb-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">المتابعة الأسبوعية</p>
                  <p className="text-[11px] text-muted-foreground">تسمح للمشتركين بتسجيل متابعة كل أسبوع</p>
                </div>
                <Switch
                  checked={pkg.features.includes('weeklyFollowUp')}
                  onCheckedChange={() => handleToggleWeeklyFollowUp(pkg)}
                  aria-label="تفعيل المتابعة الأسبوعية"
                />
              </div>

              {/* Stats */}
              <div className="bg-secondary/30 rounded-lg p-3 mb-4 space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">مدة الاشتراك</span>
                  <span className="font-bold text-foreground">{pkg.duration} {pkg.duration === 1 ? 'شهر' : 'أشهر'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">عدد المزايا</span>
                  <span className="font-bold text-foreground">{pkg.features.filter((f) => f !== 'weeklyFollowUp').length}</span>
                </div>
              </div>

              {/* Status */}
              <div className="flex gap-2">
                <Badge className={pkg.isActive ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'}>
                  {pkg.isActive ? 'مفعل' : 'معطل'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف الباقة"
        description={`هل أنت متأكد من حذف باقة ${deleteTarget?.name || ''}؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
