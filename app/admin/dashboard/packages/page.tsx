'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { currencyLabel } from '@/lib/utils';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote, ErrorBanner, EmptyState } from '@/components/dashboard/api-feedback';
import { CardGridSkeleton, TableSkeletonRows } from '@/components/dashboard/skeletons';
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
  sortOrder: number;
};

function mapPackage(pkg: any): PackageRow {
  return {
    id: pkg.id,
    name: pkg.name,
    price: pkg.price,
    currency: currencyLabel(pkg.currency),
    duration: pkg.durationMonths ?? 1,
    description: pkg.description || '',
    features: Array.isArray(pkg.features) ? pkg.features : [],
    isPopular: !!pkg.isPopular,
    isActive: !!pkg.isActive,
    sortOrder: pkg.sortOrder ?? 0,
  };
}

type CouponRow = {
  id: string;
  code: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  minAmount: number | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
};

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PackageRow | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    duration: '1',
    description: '',
    featuresText: '',
    isPopular: false,
    weeklyFollowUp: false,
  });

  // Edit package dialog
  const [editPkg, setEditPkg] = useState<PackageRow | null>(null);
  const [editForm, setEditForm] = useState({ name: '', price: '', duration: '1', description: '', featuresText: '', isPopular: false, sortOrder: '0', weeklyFollowUp: false });
  const [editSaving, setEditSaving] = useState(false);

  // Subscriptions dialog
  const [subsPkg, setSubsPkg] = useState<PackageRow | null>(null);
  const [pkgSubs, setPkgSubs] = useState<any[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);

  // Coupons
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [couponsLoaded, setCouponsLoaded] = useState(false);
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [couponEdit, setCouponEdit] = useState<CouponRow | null>(null);
  const [couponForm, setCouponForm] = useState({ code: '', type: 'PERCENTAGE', value: '', minAmount: '', maxUses: '', expiresAt: '', isActive: true });
  const [couponDeleteTarget, setCouponDeleteTarget] = useState<CouponRow | null>(null);
  const [couponSaving, setCouponSaving] = useState(false);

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
  }, [reloadKey]);

  const loadCoupons = async () => {
    try {
      const data = await api.get<any[]>('/coupons');
      if (Array.isArray(data)) setCoupons(data as CouponRow[]);
    } catch { /* coupons section degrades silently; packages still work */ } finally { setCouponsLoaded(true); }
  };

  useEffect(() => { loadCoupons(); }, []);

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

  const linesToFeatures = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);

  /** Display bullets only — the reserved weeklyFollowUp marker is a flag, so
   *  it is stripped from the text lines and re-added (once) from its switch. */
  const bulletsFromText = (text: string) => linesToFeatures(text).filter((f) => f !== 'weeklyFollowUp');

  const handleAddPackage = async () => {
    if (!formData.name.trim()) { toast.error('اسم الباقة مطلوب'); return; }
    try {
      const features = bulletsFromText(formData.featuresText);
      if (formData.weeklyFollowUp) features.push('weeklyFollowUp');
      const createdPkg = await api.post<any>('/packages', {
        name: formData.name.trim(),
        price: Number(formData.price) || 0,
        durationMonths: Number(formData.duration) || 1,
        description: formData.description.trim() || undefined,
        features,
        isPopular: formData.isPopular,
      });
      setPackages((prev) => [...prev, mapPackage(createdPkg)]);
      toast.success('تم إنشاء الباقة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر إنشاء الباقة');
      return;
    }
    setFormData({ name: '', price: '', duration: '1', description: '', featuresText: '', isPopular: false, weeklyFollowUp: false });
    setIsDialogOpen(false);
  };

  const openEdit = (pkg: PackageRow) => {
    setEditPkg(pkg);
    setEditForm({
      name: pkg.name,
      price: String(pkg.price),
      duration: String(pkg.duration),
      description: pkg.description,
      featuresText: pkg.features.filter((f) => f !== 'weeklyFollowUp').join('\n'),
      isPopular: pkg.isPopular,
      sortOrder: String(pkg.sortOrder),
      // The dialog's own switch is the source of truth on save — initialize
      // it from the marker currently stored on the package.
      weeklyFollowUp: pkg.features.includes('weeklyFollowUp'),
    });
  };

  const saveEdit = async () => {
    if (!editPkg) return;
    if (!editForm.name.trim()) { toast.error('اسم الباقة مطلوب'); return; }
    setEditSaving(true);
    try {
      // The weeklyFollowUp marker follows the dialog's switch exactly —
      // never silently preserved or dropped behind the admin's back.
      const features = bulletsFromText(editForm.featuresText);
      if (editForm.weeklyFollowUp) features.push('weeklyFollowUp');
      const updated = await api.patch<any>(`/packages/${editPkg.id}`, {
        name: editForm.name.trim(),
        price: Number(editForm.price) || 0,
        durationMonths: Number(editForm.duration) || 1,
        description: editForm.description.trim(),
        features,
        isPopular: editForm.isPopular,
        sortOrder: Number(editForm.sortOrder) || 0,
      });
      setPackages((prev) => prev.map((x) => (x.id === editPkg.id ? mapPackage(updated) : x)));
      toast.success('تم حفظ الباقة');
      setEditPkg(null);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ الباقة');
    } finally {
      setEditSaving(false);
    }
  };

  const openSubs = async (pkg: PackageRow) => {
    setSubsPkg(pkg);
    setPkgSubs([]);
    setSubsLoading(true);
    try {
      const data = await api.get<any>('/subscriptions?limit=100');
      const items = Array.isArray(data) ? data : data?.items || [];
      setPkgSubs(items.filter((s: any) => s.packageId === pkg.id || s.package?.id === pkg.id));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحميل الاشتراكات');
    } finally {
      setSubsLoading(false);
    }
  };

  // ---- Coupons ----
  const openCouponDialog = (coupon?: CouponRow) => {
    setCouponEdit(coupon || null);
    setCouponForm(coupon ? {
      code: coupon.code,
      type: coupon.type,
      value: String(coupon.value),
      minAmount: coupon.minAmount != null ? String(coupon.minAmount) : '',
      maxUses: coupon.maxUses != null ? String(coupon.maxUses) : '',
      expiresAt: coupon.expiresAt ? String(coupon.expiresAt).slice(0, 10) : '',
      isActive: coupon.isActive,
    } : { code: '', type: 'PERCENTAGE', value: '', minAmount: '', maxUses: '', expiresAt: '', isActive: true });
    setCouponDialogOpen(true);
  };

  const saveCoupon = async () => {
    if (!couponForm.code.trim() || couponForm.code.trim().length < 3) { toast.error('كود الكوبون 3 أحرف على الأقل'); return; }
    if (couponForm.value === '' || Number(couponForm.value) < 0) { toast.error('أدخل قيمة خصم صحيحة'); return; }
    setCouponSaving(true);
    try {
      const payload: Record<string, any> = {
        code: couponForm.code.trim().toUpperCase(),
        type: couponForm.type,
        value: Number(couponForm.value),
        isActive: couponForm.isActive,
      };
      if (couponForm.minAmount !== '') payload.minAmount = Number(couponForm.minAmount);
      if (couponForm.maxUses !== '') payload.maxUses = Math.trunc(Number(couponForm.maxUses));
      if (couponForm.expiresAt) payload.expiresAt = new Date(`${couponForm.expiresAt}T23:59:59`).toISOString();
      if (couponEdit) {
        await api.patch(`/coupons/${couponEdit.id}`, payload);
        toast.success('تم حفظ الكوبون');
      } else {
        await api.post('/coupons', payload);
        toast.success('تم إنشاء الكوبون');
      }
      setCouponDialogOpen(false);
      await loadCoupons();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ الكوبون');
    } finally {
      setCouponSaving(false);
    }
  };

  const toggleCoupon = async (coupon: CouponRow) => {
    try {
      await api.patch(`/coupons/${coupon.id}`, { isActive: !coupon.isActive });
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? { ...c, isActive: !c.isActive } : c)));
      toast.success(coupon.isActive ? 'تم تعطيل الكوبون' : 'تم تفعيل الكوبون');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث الكوبون');
    }
  };

  const deleteCoupon = async () => {
    if (!couponDeleteTarget) return;
    try {
      await api.delete(`/coupons/${couponDeleteTarget.id}`);
      setCoupons((prev) => prev.filter((c) => c.id !== couponDeleteTarget.id));
      toast.success('تم حذف الكوبون');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف الكوبون');
    }
    setCouponDeleteTarget(null);
  };
  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <Box className="w-6 h-6 text-orange-500" />
              إدارة الباقات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد الباقات: {packages.length}</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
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
                  <Label htmlFor="pkg-price" className="text-sm font-medium">السعر (ج.م)</Label>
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
                <div className="space-y-2">
                  <Label htmlFor="pkg-desc" className="text-sm font-medium">وصف الباقة (يظهر للعميل عند الاشتراك)</Label>
                  <textarea
                    id="pkg-desc"
                    rows={2}
                    placeholder="وصف مختصر يشرح لمن تناسب هذه الباقة"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pkg-features" className="text-sm font-medium">المزايا (ميزة في كل سطر)</Label>
                  <textarea
                    id="pkg-features"
                    rows={4}
                    placeholder={'خطة غذائية مخصصة\nمتابعة أسبوعية\nدعم عبر المحادثة'}
                    value={formData.featuresText}
                    onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                  <Switch checked={formData.isPopular} onCheckedChange={(v) => setFormData({ ...formData, isPopular: v })} />
                  <Label className="flex-1">باقة مميزة (الأكثر شهرة)</Label>
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                  <Switch checked={formData.weeklyFollowUp} onCheckedChange={(v) => setFormData({ ...formData, weeklyFollowUp: v })} />
                  <div className="flex-1">
                    <Label>المتابعة الأسبوعية</Label>
                    <p className="text-[11px] text-muted-foreground mt-0.5">تسمح للمشتركين بتسجيل متابعة كل أسبوع</p>
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddPackage}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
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

        {loadError && <ErrorBanner message="تعذر تحميل الباقات من الخادم — تحقق من الاتصال وحاول مجدداً." onRetry={() => { setLoading(true); setLoadError(false); setReloadKey((k) => k + 1); }} />}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">إجمالي الباقات</p>
            <p className="text-2xl font-black text-foreground">{loading ? '—' : (packages.length)}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">الباقات المفعّلة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">
              {packages.filter((p) => p.isActive).length}
            </p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-muted-foreground text-xs mb-1">متوسط السعر</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">
              {packages.length > 0
                ? `${Math.round(packages.reduce((sum, p) => sum + p.price, 0) / packages.length).toLocaleString('ar-EG-u-nu-latn')} ج.م`
                : '—'}
            </p>
          </div>
        </div>

        {/* Packages Grid */}
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : packages.length === 0 && !loadError && (
          <EmptyState title="لا توجد باقات لعرضها" description="عند إضافة عناصر جديدة ستظهر هنا." />
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg) => (
            <div key={pkg.id} className="relative flex h-full flex-col bg-card border border-border rounded-2xl p-6 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-md">
              {/* Popular Badge */}
              {pkg.isPopular && (
                <div className="absolute -top-3 right-6 bg-gradient-to-l from-orange-500 to-orange-600 text-white px-3.5 py-1 text-xs font-bold rounded-full shadow-glow">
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
                    <DropdownMenuItem onClick={() => openEdit(pkg)}>تعديل</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => openSubs(pkg)}>عرض الاشتراكات</DropdownMenuItem>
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
              <div className="mt-auto flex items-center gap-3 p-3 rounded-lg bg-secondary/30 mb-4">
                <Switch
                    checked={pkg.features.includes('weeklyFollowUp')}
                    onCheckedChange={() => handleToggleWeeklyFollowUp(pkg)}
                    aria-label="تفعيل المتابعة الأسبوعية"
                  />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">المتابعة الأسبوعية</p>
                  <p className="text-[11px] text-muted-foreground">تسمح للمشتركين بتسجيل متابعة كل أسبوع</p>
                </div>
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

        {/* Coupons */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div>
              <h2 className="font-black text-foreground">كوبونات الخصم</h2>
              <p className="text-xs text-muted-foreground mt-0.5">تُطبق فعلياً عند إنشاء الاشتراك عبر /coupons/validate وخصم السعر.</p>
            </div>
            <Button onClick={() => openCouponDialog()} className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg" size="sm">
              <Plus className="w-4 h-4 ml-2" />
              إضافة كوبون
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold">الكود</th>
                  <th className="px-6 py-3 text-right font-semibold">الخصم</th>
                  <th className="px-6 py-3 text-right font-semibold">الحد الأدنى</th>
                  <th className="px-6 py-3 text-right font-semibold">الاستخدام</th>
                  <th className="px-6 py-3 text-right font-semibold">الانتهاء</th>
                  <th className="px-6 py-3 text-right font-semibold">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {!couponsLoaded ? (
                  <TableSkeletonRows rows={3} cols={7} />
                ) : coupons.length === 0 && (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">لا توجد كوبونات بعد</td></tr>
                )}
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-secondary/20">
                    <td className="px-6 py-3 font-bold" dir="ltr">{c.code}</td>
                    <td className="px-6 py-3">{c.type === 'PERCENTAGE' ? `${c.value}%` : `${c.value} ج.م`}</td>
                    <td className="px-6 py-3 text-muted-foreground">{c.minAmount != null ? `${c.minAmount} ج.م` : '—'}</td>
                    <td className="px-6 py-3 text-muted-foreground">{c.usedCount}{c.maxUses != null ? ` / ${c.maxUses}` : ''}</td>
                    <td className="px-6 py-3 text-muted-foreground">{c.expiresAt ? String(c.expiresAt).slice(0, 10) : 'بدون انتهاء'}</td>
                    <td className="px-6 py-3">
                      {(() => {
                        // Mirror backend validate(): inactive, expired, or exhausted
                        // coupons are rejected for clients — the badge must say so.
                        const expired = !!c.expiresAt && new Date(c.expiresAt) < new Date();
                        const exhausted = c.maxUses != null && c.usedCount >= c.maxUses;
                        if (!c.isActive) return <Badge className="bg-orange-500/20 text-orange-700 dark:text-orange-400">معطل</Badge>;
                        if (expired) return <Badge className="bg-red-500/20 text-red-700 dark:text-red-400">منتهي</Badge>;
                        if (exhausted) return <Badge className="bg-red-500/20 text-red-700 dark:text-red-400">مستنفد</Badge>;
                        return <Badge className="bg-green-500/20 text-green-700 dark:text-green-400">مفعل</Badge>;
                      })()}
                    </td>
                    <td className="px-6 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="sm" className="rounded-lg" onClick={() => openCouponDialog(c)}>تعديل</Button>
                        <Button variant="ghost" size="sm" className="rounded-lg" onClick={() => toggleCoupon(c)}>{c.isActive ? 'تعطيل' : 'تفعيل'}</Button>
                        <Button variant="ghost" size="sm" className="rounded-lg text-destructive" onClick={() => setCouponDeleteTarget(c)}>حذف</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit package dialog */}
      <Dialog open={!!editPkg} onOpenChange={(o) => !o && setEditPkg(null)}>
        <DialogContent className="rounded-2xl max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تعديل الباقة</DialogTitle>
            <DialogDescription>التعديلات تظهر فوراً في صفحة الاشتراك للعملاء.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>اسم الباقة</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="rounded-lg" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>السعر (ج.م)</Label>
                <Input type="number" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>المدة (أشهر)</Label>
                <Input type="number" value={editForm.duration} onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>ترتيب العرض</Label>
                <Input type="number" value={editForm.sortOrder} onChange={(e) => setEditForm({ ...editForm, sortOrder: e.target.value })} className="rounded-lg" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>وصف الباقة</Label>
              <textarea rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div className="space-y-2">
              <Label>المزايا (ميزة في كل سطر)</Label>
              <textarea rows={5} value={editForm.featuresText} onChange={(e) => setEditForm({ ...editForm, featuresText: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
              <Switch checked={editForm.isPopular} onCheckedChange={(v) => setEditForm({ ...editForm, isPopular: v })} />
              <Label className="flex-1">باقة مميزة (الأكثر شهرة)</Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
              <Switch checked={editForm.weeklyFollowUp} onCheckedChange={(v) => setEditForm({ ...editForm, weeklyFollowUp: v })} />
              <div className="flex-1">
                <Label>المتابعة الأسبوعية</Label>
                <p className="text-[11px] text-muted-foreground mt-0.5">تسمح للمشتركين بتسجيل متابعة كل أسبوع — تُحفظ مع باقي التعديلات</p>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={saveEdit} disabled={editSaving} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">{editSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</Button>
              <Button onClick={() => setEditPkg(null)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Subscriptions dialog */}
      <Dialog open={!!subsPkg} onOpenChange={(o) => !o && setSubsPkg(null)}>
        <DialogContent className="rounded-2xl max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>اشتراكات باقة {subsPkg?.name}</DialogTitle>
            <DialogDescription>كل الاشتراكات المسجلة على هذه الباقة.</DialogDescription>
          </DialogHeader>
          {subsLoading ? <LoadingNote /> : pkgSubs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">لا توجد اشتراكات على هذه الباقة بعد</p>
          ) : (
            <div className="space-y-2">
              {pkgSubs.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm">
                  <div>
                    <p className="font-semibold">{s.trainee?.fullName || s.user?.fullName || 'مشترك'}</p>
                    <p className="text-xs text-muted-foreground">{s.trainee?.email || s.user?.email || ''}</p>
                  </div>
                  <div className="text-left">
                    <Badge className={s.status === 'ACTIVE' ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'}>{s.status}</Badge>
                    <p className="text-[11px] text-muted-foreground mt-1">{s.endDate ? `ينتهي ${String(s.endDate).slice(0, 10)}` : 'بدون تاريخ انتهاء'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Coupon create/edit dialog */}
      <Dialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle>{couponEdit ? 'تعديل الكوبون' : 'إضافة كوبون خصم'}</DialogTitle>
            <DialogDescription>يُحتسب الخصم تلقائياً عند استخدام الكود في الاشتراك.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>كود الكوبون</Label>
              <Input dir="ltr" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} placeholder="WELCOME10" className="rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>نوع الخصم</Label>
                <select value={couponForm.type} onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground">
                  <option value="PERCENTAGE">نسبة مئوية %</option>
                  <option value="FIXED">مبلغ ثابت (ج.م)</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>قيمة الخصم</Label>
                <Input type="number" value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>الحد الأدنى للمبلغ (اختياري)</Label>
                <Input type="number" value={couponForm.minAmount} onChange={(e) => setCouponForm({ ...couponForm, minAmount: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>أقصى عدد استخدامات (اختياري)</Label>
                <Input type="number" value={couponForm.maxUses} onChange={(e) => setCouponForm({ ...couponForm, maxUses: e.target.value })} className="rounded-lg" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>تاريخ الانتهاء (اختياري)</Label>
              <Input type="date" value={couponForm.expiresAt} onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })} className="rounded-lg" />
            </div>
            <div className="rounded-lg border border-border px-3 py-2 space-y-2">
              <div className="flex items-center gap-3">
                <Switch checked={couponForm.isActive} onCheckedChange={(v) => setCouponForm({ ...couponForm, isActive: v })} />
                <Label className="flex-1">مفتاح تشغيل الكوبون</Label>
              </div>
              {(() => {
                // Effective status mirrors backend validate(): the switch alone
                // doesn't mean the coupon works — expiry/exhaustion override it.
                const formExpired = !!couponForm.expiresAt && new Date(`${couponForm.expiresAt}T23:59:59`) < new Date();
                const formMax = couponForm.maxUses === '' ? null : Number(couponForm.maxUses);
                const exhausted = !!couponEdit && formMax != null && !Number.isNaN(formMax) && couponEdit.usedCount >= formMax;
                if (!couponForm.isActive) return <p className="text-xs text-orange-600 dark:text-orange-400">الحالة الفعلية: معطّل يدويًا — مش هيشتغل مع العملاء.</p>;
                if (formExpired) return <p className="text-xs text-red-600 dark:text-red-400">الحالة الفعلية: منتهي الصلاحية — رغم إن مفتاح التشغيل مفتوح، الكوبون مش هيشتغل مع العملاء لحد ما تمدد تاريخ الانتهاء.</p>;
                if (exhausted) return <p className="text-xs text-red-600 dark:text-red-400">الحالة الفعلية: مستنفد — عدد الاستخدامات خلص، الكوبون مش هيشتغل مع العملاء لحد ما تزود الحد الأقصى.</p>;
                return <p className="text-xs text-green-600 dark:text-green-400">الحالة الفعلية: شغال — العملاء يقدروا يستخدموا الكود.</p>;
              })()}
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={saveCoupon} disabled={couponSaving} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">{couponSaving ? 'جاري الحفظ...' : 'حفظ الكوبون'}</Button>
              <Button onClick={() => setCouponDialogOpen(false)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!couponDeleteTarget}
        title="حذف الكوبون"
        description={`هل أنت متأكد من حذف كوبون ${couponDeleteTarget?.code || ''}؟ لن يعمل الكود بعد الحذف.`}
        onCancel={() => setCouponDeleteTarget(null)}
        onConfirm={deleteCoupon}
      />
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
