'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, PHOTO_TYPE_LABELS, ProgressPhoto, ProgressPhotoType, tokenStore, uploadProgressPhoto } from '@/lib/api';
import { toast } from 'sonner';
import { ChartSkeleton, ListSkeleton } from '@/components/dashboard/skeletons';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatShortDate } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  BarChart3,
  TrendingDown,
  Camera,
  Ruler,
  Calendar,
  Plus,
  Download,
  LineChart,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Upload,
} from 'lucide-react';
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

/** The four angles a trainee uploads, in display order. */
const PHOTO_SLOTS: ProgressPhotoType[] = ['FRONT', 'SIDE_LEFT', 'SIDE_RIGHT', 'BACK'];

type CheckInRow = {
  week: number;
  date: string;
  weight: number;
  bodyFat: number;
  photos: { front: string; side: string; back: string };
  photoList: ProgressPhoto[];
  measurements: { chest: number; waist: number; hips: number; arm: number; thigh: number };
  notes: string;
  status: string;
  coachFeedback: string;
};

/** Display helper: real values only — missing measurements render as a dash, never a fake 0. */
function fmtMeasure(v?: number | null): string {
  return typeof v === 'number' && v > 0 ? String(v) : '—';
}

/** One labelled upload slot for a single photo angle (front / side-left / side-right / back). */
function PhotoUploadSlot({
  type,
  latestUrl,
  onUploaded,
}: {
  type: ProgressPhotoType;
  latestUrl?: string;
  onUploaded: (photo: ProgressPhoto) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const upload = async () => {
    if (!file) return;
    if (!tokenStore.access) { toast.error('سجّل الدخول أولاً لرفع صور حقيقية'); return; }
    setUploading(true);
    try {
      const photo = await uploadProgressPhoto(file, type);
      onUploaded(photo);
      setFile(null);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = '';
      toast.success(`تم رفع الصورة (${PHOTO_TYPE_LABELS[type]})`);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر رفع الصورة');
    } finally {
      setUploading(false);
    }
  };

  const shown = preview || latestUrl;
  return (
    <div className="border border-border rounded-xl p-3 space-y-3 bg-secondary/20">
      <p className="text-sm font-bold text-foreground text-center">{PHOTO_TYPE_LABELS[type]}</p>
      <div className="aspect-square bg-secondary rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed border-border">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <LightboxImage src={shown} alt={PHOTO_TYPE_LABELS[type]} className="w-full h-full object-cover" />
        ) : (
          <div className="text-center">
            <Camera className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">لا توجد صورة بعد</p>
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" aria-label={`رفع صورة ${PHOTO_TYPE_LABELS[type]}`} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => inputRef.current?.click()} className="flex-1 rounded-lg" disabled={uploading}>
          <ImagePlus className="w-4 h-4 ml-1" />
          {file ? 'تغيير' : 'اختيار'}
        </Button>
        <Button type="button" onClick={upload} disabled={!file || uploading} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
          {uploading ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Upload className="w-4 h-4 ml-1" />}
          {uploading ? 'جاري الرفع...' : 'رفع'}
        </Button>
      </div>
      {latestUrl && !preview && <p className="text-[11px] text-green-600 dark:text-green-400 text-center font-semibold">✓ توجد صورة مرفوعة لهذه الزاوية</p>}
    </div>
  );
}

export default function ProgressPage() {
  const [activeTab, setActiveTab] = useState('weight');
  const [checkIns, setCheckIns] = useState<CheckInRow[]>([]);
  const [progressData, setProgressData] = useState<any | null>(null);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [photosFromApi, setPhotosFromApi] = useState(false);
  const [fromApi, setFromApi] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ weight: '', bodyFat: '', notes: '', chest: '', waist: '', hips: '', arm: '', thigh: '' });
  const [eligibility, setEligibility] = useState<any | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.access) { setLoading(false); setLoadError(true); return; }
      setLoadError(false);
      // Check-in eligibility (subscription + package feature + this week).
      try {
        const elig = await api.get<any>('/check-ins/eligibility');
        if (!cancelled && elig) setEligibility(elig);
      } catch { /* gate state unknown — add button stays hidden, backend still enforces */ }
      // Progress payload (profile + summary + weight series) — goals come from here.
      try {
        const prog = await api.get<any>('/trainees/me/progress');
        if (!cancelled && prog) setProgressData(prog);
      } catch { /* progress summary unavailable — cards fall back to check-in data only */ }
      try {
        const data = await api.get<any[]>('/check-ins');
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setCheckIns(data.map((c: any) => ({
            week: c.weekNumber,
            date: (c.createdAt || '').slice(0, 10),
            weight: c.weight,
            bodyFat: c.bodyFat ?? 0,
            photos: { front: '', side: '', back: '' },
            photoList: Array.isArray(c.photos) ? c.photos : [],
            measurements: {
              chest: c.measurements?.chest ?? 0,
              waist: c.measurements?.waist ?? 0,
              hips: c.measurements?.hips ?? 0,
              arm: c.measurements?.arm ?? 0,
              thigh: c.measurements?.thigh ?? 0,
            },
            notes: c.notes || '',
            status: c.coachFeedback ? 'reviewed' : 'pending',
            coachFeedback: c.coachFeedback || '',
          })));
          setFromApi(true);
        } else if (!cancelled) {
          setCheckIns([]);
          setFromApi(true);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
      // Progress photos are independent of check-ins: fetch them separately so
      // a photos failure never hides real check-in data (and vice versa).
      try {
        const list = await api.get<ProgressPhoto[]>('/progress-photos');
        if (!cancelled && Array.isArray(list)) {
          setPhotos(list);
          setPhotosFromApi(true);
        }
      } catch { /* API down — photos section simply stays empty */ }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const handleAddCheckIn = async () => {
    const weight = Number(form.weight);
    if (!weight || weight <= 0) { toast.error('أدخل وزناً صحيحاً'); return; }
    if (!tokenStore.access) {
      toast.error('سجّل الدخول أولاً لإضافة متابعة حقيقية');
      return;
    }
    setSubmitting(true);
    try {
      const nextWeek = checkIns.length > 0 ? Math.max(...checkIns.map((c) => c.week)) + 1 : 1;
      const measurements: Record<string, number> = {};
      (['chest', 'waist', 'hips', 'arm', 'thigh'] as const).forEach((k) => {
        const v = Number(form[k]);
        if (Number.isFinite(v) && v > 0) measurements[k] = v;
      });
      const createdCi = await api.post<any>('/check-ins', {
        weekNumber: nextWeek,
        weight,
        bodyFat: form.bodyFat ? Number(form.bodyFat) : undefined,
        measurements: Object.keys(measurements).length ? measurements : undefined,
        notes: form.notes || undefined,
      });
      setCheckIns((prev) => [{
        week: createdCi.weekNumber, date: (createdCi.createdAt || '').slice(0, 10),
        weight: createdCi.weight, bodyFat: createdCi.bodyFat ?? 0,
        photos: { front: '', side: '', back: '' },
        photoList: [],
        measurements: { chest: 0, waist: 0, hips: 0, arm: 0, thigh: 0 },
        notes: createdCi.notes || '', status: 'pending', coachFeedback: '',
      }, ...prev]);
      setFromApi(true);
      setForm({ weight: '', bodyFat: '', notes: '', chest: '', waist: '', hips: '', arm: '', thigh: '' });
      setDialogOpen(false);
      setReloadKey((k) => k + 1);
      toast.success('تم حفظ المتابعة الأسبوعية');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ المتابعة');
    } finally {
      setSubmitting(false);
    }
  };

  // ---- Real derivations only (API progress payload + check-ins) ----
  const sortedAsc = [...checkIns].sort((a, b) => a.week - b.week);
  const profile = progressData?.profile ?? null;
  const summary = progressData?.summary ?? null;
  const startWeight: number | null = summary?.startWeight ?? sortedAsc[0]?.weight ?? profile?.currentWeight ?? null;
  const currentWeight: number | null = summary?.currentWeight ?? sortedAsc[sortedAsc.length - 1]?.weight ?? profile?.currentWeight ?? null;
  const targetWeight: number | null = profile?.targetWeight ?? null;
  const withFat = sortedAsc.filter((c) => c.bodyFat > 0);
  const startFat: number | null = withFat[0]?.bodyFat ?? null;
  const currentFat: number | null = withFat[withFat.length - 1]?.bodyFat ?? profile?.bodyFatPercentage ?? null;
  const weightProgress =
    startWeight != null && currentWeight != null && targetWeight != null && startWeight !== targetWeight
      ? Math.min(100, Math.max(0, ((startWeight - currentWeight) / (startWeight - targetWeight)) * 100))
      : null;
  // Current week of the program (1-based, matches the dashboard home's
  // "الأسبوع 1 من برنامجك") — NOT elapsed full weeks, so a program that
  // started 2 days ago correctly shows week 1, never "0 أسابيع".
  const programWeek = (() => {
    if (!profile?.startDate) return null;
    const start = new Date(profile.startDate);
    if (isNaN(start.getTime())) return null;
    return Math.max(1, Math.floor((Date.now() - start.getTime()) / (7 * 86400000)) + 1);
  })();

  const displayWeightData = sortedAsc.map((c) => ({ week: `الأسبوع ${c.week}`, weight: c.weight, date: c.date }));

  const displayMeasurementsData = sortedAsc
    .filter((c) => [c.measurements.chest, c.measurements.waist, c.measurements.hips, c.measurements.arm, c.measurements.thigh].some((v) => v > 0))
    .map((c) => ({
      week: `الأسبوع ${c.week}`,
      chest: c.measurements.chest || undefined,
      waist: c.measurements.waist || undefined,
      hips: c.measurements.hips || undefined,
      arm: c.measurements.arm || undefined,
      thigh: c.measurements.thigh || undefined,
    }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-foreground sm:text-[28px]">
              <BarChart3 className="w-6 h-6 text-orange-500" />
              التقدم والقياسات
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">متابعة تقدمك والقياسات الأسبوعية</p>
            {loadError && !loading && (
              <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
                <span>تعذر تحميل بيانات التقدم من الخادم</span>
                <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg" onClick={() => setReloadKey((k) => k + 1)}>
                  إعادة المحاولة
                </Button>
              </div>
            )}
          </div>
          {eligibility?.allowed ? (
            <Button onClick={() => setDialogOpen(true)} className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl px-6 h-11 shadow-lg shadow-orange-500/25">
              <Plus className="w-4 h-4 ml-2" />
              إضافة متابعة
            </Button>
          ) : eligibility?.alreadyCheckedInThisWeek ? (
            <Badge className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30 font-semibold px-4 py-2">
              <CheckCircle2 className="w-4 h-4 ml-1" />
              سجلت متابعة هذا الأسبوع
            </Badge>
          ) : null}
        </div>

        {/* Locked state: adding check-ins needs an active subscription whose
            package includes weekly follow-up (backend enforces it too). */}
        {eligibility && !eligibility.hasActiveSubscription && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <p className="text-sm text-foreground flex-1">
              <b>تسجيل المتابعات مقفول</b>
              <span className="text-muted-foreground"> — {eligibility.reason || 'تحتاج اشتراكاً نشطاً في خطة تشمل المتابعة الأسبوعية.'}</span>
            </p>
            <a href="/dashboard/subscription">
              <Button size="sm" className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shrink-0">اشترك الآن</Button>
            </a>
          </div>
        )}
        {eligibility && eligibility.hasActiveSubscription && !eligibility.packageAllowsWeeklyFollowUp && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <p className="text-sm text-foreground flex-1">
              <b>خطتك لا تشمل المتابعة الأسبوعية</b>
              <span className="text-muted-foreground"> — رقِّ خطتك من صفحة الاشتراك لتفعيل تسجيل المتابعات.</span>
            </p>
            <a href="/dashboard/subscription">
              <Button size="sm" className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold shrink-0">ترقية الخطة</Button>
            </a>
          </div>
        )}

        {/* Progress Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Weight Progress — from the API progress payload */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-foreground">الوزن</h3>
              <TrendingDown className="w-5 h-5 text-green-500" />
            </div>
            {loading ? (
              <div className="space-y-2.5" aria-hidden="true"><Skeleton className="h-9 w-28 rounded-lg" /><Skeleton className="h-3.5 w-40" /><Skeleton className="h-2.5 w-full rounded-full" /></div>
            ) : currentWeight != null ? (
              <>
                <div className="space-y-3">
                  <div className="text-3xl font-black text-foreground">{currentWeight} كجم</div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    {startWeight != null && <p>بدأت من {startWeight} كجم</p>}
                    {targetWeight != null && <p>الهدف {targetWeight} كجم</p>}
                  </div>
                  {weightProgress != null && (
                    <>
                      <div className="bg-secondary rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-l from-green-500 to-green-400 rounded-full transition-all"
                          style={{ width: `${weightProgress}%` }}
                        />
                      </div>
                      <div className="text-xs font-bold text-green-600 dark:text-green-400">
                        {weightProgress.toFixed(0)}% من الهدف
                      </div>
                    </>
                  )}
                </div>
                {startWeight != null && (
                  <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                    {currentWeight - startWeight < 0
                      ? `خسرت ${Math.abs(currentWeight - startWeight).toFixed(1)} كجم منذ البداية`
                      : currentWeight - startWeight > 0
                      ? `زدت ${(currentWeight - startWeight).toFixed(1)} كجم منذ البداية`
                      : 'لا تغيير عن وزن البداية بعد'}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">لا توجد بيانات وزن بعد — أضف أول متابعة لبدء التتبع.</p>
            )}
          </div>

          {/* Body Fat — latest real reading; the API has no fat target, so none is shown */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-foreground">الدهون</h3>
              <TrendingDown className="w-5 h-5 text-red-500" />
            </div>
            {loading ? (
              <div className="space-y-2.5" aria-hidden="true"><Skeleton className="h-9 w-28 rounded-lg" /><Skeleton className="h-3.5 w-40" /><Skeleton className="h-2.5 w-full rounded-full" /></div>
            ) : currentFat != null ? (
              <>
                <div className="space-y-3">
                  <div className="text-3xl font-black text-foreground">{currentFat}%</div>
                  {startFat != null && startFat !== currentFat && (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>كانت {startFat}% في أول متابعة مسجلة</p>
                    </div>
                  )}
                </div>
                {startFat != null && (
                  <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                    {currentFat - startFat < 0
                      ? `انخفضت ${Math.abs(currentFat - startFat).toFixed(1)}% منذ أول متابعة`
                      : currentFat - startFat > 0
                      ? `ارتفعت ${(currentFat - startFat).toFixed(1)}% منذ أول متابعة`
                      : 'لا تغيير منذ أول متابعة'}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">لا توجد قراءات لنسبة الدهون بعد — أضفها في متابعتك القادمة.</p>
            )}
          </div>

          {/* Timeline — derived from the profile start date and real check-in count */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-foreground">الجدول</h3>
              <Calendar className="w-5 h-5 text-blue-500" />
            </div>
            <div className="space-y-3">
              {loading ? (
                <ListSkeleton rows={2} />
              ) : (
                <>
                  <div className="text-3xl font-black text-foreground">
                    {programWeek != null ? `${programWeek} ${programWeek === 1 ? 'أسبوع' : 'أسابيع'}` : `${checkIns.length} متابعة`}
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    {profile?.startDate && <p>انطلاقاً من {formatShortDate(profile.startDate)}</p>}
                    <p>{checkIns.length} متابعة أسبوعية مسجلة</p>
                    {sortedAsc.length > 0 && <p>آخر متابعة: {formatShortDate(sortedAsc[sortedAsc.length - 1].date)}</p>}
                  </div>
                </>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
              بيانات حقيقية من متابعاتك المسجلة في المنصة
            </div>
          </div>
        </div>

        {/* Charts */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 rounded-xl h-11 p-1 bg-secondary">
            <TabsTrigger value="weight" className="rounded-lg font-semibold">
              منحنى الوزن
            </TabsTrigger>
            <TabsTrigger value="measurements" className="rounded-lg font-semibold">
              القياسات
            </TabsTrigger>
          </TabsList>

          {/* Weight Chart */}
          <TabsContent value="weight" className="mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h3 className="font-bold text-foreground mb-4">تطور الوزن الأسبوعي</h3>
              {loading ? (
                <ChartSkeleton />
              ) : displayWeightData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-10">لا توجد بيانات وزن بعد — أضف متابعتك الأولى ليظهر المنحنى هنا.</p>
              ) : (
              <>
              <ResponsiveContainer width="100%" height={300}>
                <RechartsLineChart data={displayWeightData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis domain={[(dataMin: number) => Math.floor(dataMin - 2), (dataMax: number) => Math.ceil(dataMax + 2)]} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                    }}
                    formatter={(value) => [`${value} كجم`, 'الوزن']}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="#f97316"
                    strokeWidth={3}
                    dot={{ fill: '#f97316', r: displayWeightData.length === 1 ? 7 : 5 }}
                    activeDot={{ r: 7 }}
                  />
                </RechartsLineChart>
              </ResponsiveContainer>
              {displayWeightData.length === 1 && (
                <p className="text-xs text-muted-foreground text-center mt-3">
                  هذه أول نقطة مسجلة ({displayWeightData[0].weight} كجم) — المنحنى سيتضح أكثر مع تسجيل متابعات أسبوعية إضافية.
                </p>
              )}
              </>
              )}
            </div>
          </TabsContent>

          {/* Measurements Chart */}
          <TabsContent value="measurements" className="mt-6">
            <div className="bg-card border border-border rounded-2xl p-6">
              <h3 className="font-bold text-foreground mb-4">تطور القياسات (بالسنتيمتر)</h3>
              {loading ? (
                <ChartSkeleton />
              ) : displayMeasurementsData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-10">لا توجد قياسات مسجلة بعد — أضف قياساتك (الصدر، الخصر...) في متابعاتك ليظهر تطورها هنا.</p>
              ) : (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsBarChart data={displayMeasurementsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                    }}
                    formatter={(value) => [`${value} سم`, 'القياس']}
                  />
                  <Bar dataKey="chest" fill="#f97316" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="waist" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="hips" fill="#ec4899" radius={[6, 6, 0, 0]} />
                </RechartsBarChart>
              </ResponsiveContainer>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Progress Photos Upload — the four angles */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-xl font-black text-foreground flex items-center gap-2">
              <Camera className="w-5 h-5 text-orange-500" />
              صور التقدم
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              ارفع صورك من أربع زوايا — أمامي، جانبي أيسر، جانبي أيمن، خلفي — ليتابع مدربك تطورك بصرياً.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {PHOTO_SLOTS.map((type) => (
              <PhotoUploadSlot
                key={type}
                type={type}
                latestUrl={photos.find((p) => p.type === type)?.url}
                onUploaded={(photo) => { setPhotos((prev) => [photo, ...prev]); setPhotosFromApi(true); setReloadKey((k) => k + 1); }}
              />
            ))}
          </div>

          {/* All uploaded photos from the API */}
          {photosFromApi && (
            <div className="pt-2">
              <h3 className="font-bold text-foreground mb-3">صوري المرفوعة ({photos.length})</h3>
              {photos.length === 0 ? (
                <p className="text-sm text-muted-foreground">لا توجد صور مرفوعة بعد — اختر صورة من أحد الأقسام بالأعلى ثم اضغط «رفع».</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {photos.map((photo) => (
                    <figure key={photo.id} className="border border-border rounded-xl overflow-hidden bg-secondary/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <LightboxImage src={photo.url} alt={PHOTO_TYPE_LABELS[photo.type] || photo.type} className="w-full aspect-square object-cover" />
                      <figcaption className="p-2 flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground">{PHOTO_TYPE_LABELS[photo.type] || photo.type}</span>
                        <span className="text-muted-foreground">{formatShortDate(photo.createdAt)}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Check-ins History */}
        {fromApi && checkIns.length === 0 && (
          <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center">
            <p className="font-bold text-foreground mb-1">لا توجد متابعات بعد</p>
            <p className="text-sm text-muted-foreground">أضف أول متابعة أسبوعية لبدء تتبع تقدمك الحقيقي.</p>
          </div>
        )}
        <div className="space-y-4">
          <h2 className="text-xl font-black text-foreground flex items-center gap-2">
            <Camera className="w-5 h-5 text-orange-500" />
            المتابعات الأسبوعية
          </h2>
          {checkIns.map((checkIn, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-foreground">الأسبوع {checkIn.week}</h3>
                  <p className="text-sm text-muted-foreground">{formatShortDate(checkIn.date)}</p>
                </div>
                {checkIn.status === 'reviewed' && (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 font-semibold">
                    <CheckCircle2 className="w-3 h-3 ml-1" />
                    تمت المراجعة
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6 p-4 bg-secondary/30 rounded-xl">
                <div className="text-center">
                  <div className="text-xs text-muted-foreground mb-1">الوزن</div>
                  <div className="font-bold text-foreground">{checkIn.weight} كجم</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-muted-foreground mb-1">الدهون</div>
                  <div className="font-bold text-orange-500">{checkIn.bodyFat > 0 ? `${checkIn.bodyFat}%` : '—'}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-muted-foreground mb-1">الصدر</div>
                  <div className="font-bold text-foreground">{fmtMeasure(checkIn.measurements.chest)}{checkIn.measurements.chest > 0 ? 'سم' : ''}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-muted-foreground mb-1">الخصر</div>
                  <div className="font-bold text-foreground">{fmtMeasure(checkIn.measurements.waist)}{checkIn.measurements.waist > 0 ? 'سم' : ''}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-muted-foreground mb-1">الأرجل</div>
                  <div className="font-bold text-foreground">{fmtMeasure(checkIn.measurements.thigh)}{checkIn.measurements.thigh > 0 ? 'سم' : ''}</div>
                </div>
              </div>

              {/* Photos — real uploaded photos for this check-in, by angle */}
              <div className="mb-4 p-4 bg-secondary/20 rounded-xl">
                <p className="text-xs font-bold text-muted-foreground mb-3">📸 الصور</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PHOTO_SLOTS.map((type) => {
                    const photo = checkIn.photoList.find((p) => p.type === type);
                    return (
                      <div key={type} className="aspect-square bg-secondary rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed border-border">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <LightboxImage src={photo.url} alt={PHOTO_TYPE_LABELS[type]} className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center">
                            <Camera className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
                            <p className="text-xs text-muted-foreground">{PHOTO_TYPE_LABELS[type]}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* Legacy single "SIDE" photos (uploaded before the left/right split) */}
                {checkIn.photoList.some((p) => p.type === 'SIDE') && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                    {checkIn.photoList.filter((p) => p.type === 'SIDE').map((photo) => (
                      <div key={photo.id} className="aspect-square bg-secondary rounded-lg overflow-hidden border-2 border-dashed border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <LightboxImage src={photo.url} alt={PHOTO_TYPE_LABELS.SIDE} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes and Feedback */}
              <div className="grid md:grid-cols-2 gap-4">
                {checkIn.notes && (
                  <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-4">
                    <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-2">📝 ملاحظاتك</p>
                    <p className="text-sm text-blue-600 dark:text-blue-300">{checkIn.notes}</p>
                  </div>
                )}
                {checkIn.coachFeedback && (
                  <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-xl p-4">
                    <p className="text-xs font-bold text-green-700 dark:text-green-400 mb-2">💭 رد المدرب</p>
                    <p className="text-sm text-green-600 dark:text-green-300">{checkIn.coachFeedback}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>إضافة متابعة أسبوعية</DialogTitle>
            <DialogDescription>سجّل وزنك الحالي وملاحظاتك وسيطّلع عليها مدربك</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-semibold">الوزن (كجم) *</Label>
              <Input type="number" step="0.1" dir="ltr" value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="85.5" className="h-11" />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">نسبة الدهون % (اختياري)</Label>
              <Input type="number" step="0.1" dir="ltr" value={form.bodyFat}
                onChange={(e) => setForm({ ...form, bodyFat: e.target.value })} placeholder="20" className="h-11" />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">قياسات الجسم (سم — اختياري)</Label>
              <div className="grid grid-cols-5 gap-2">
                {([
                  ['chest', 'الصدر'], ['waist', 'الخصر'], ['hips', 'الورك'], ['arm', 'الذراع'], ['thigh', 'الفخذ'],
                ] as const).map(([k, label]) => (
                  <div key={k} className="space-y-1">
                    <span className="text-[11px] text-muted-foreground font-semibold">{label}</span>
                    <Input type="number" step="0.1" dir="ltr" value={form[k]}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="h-10 px-2 text-center" />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">ملاحظات</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="كيف كان أسبوعك؟" rows={3} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={handleAddCheckIn} disabled={submitting}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg">
                {submitting ? 'جاري الحفظ...' : 'حفظ المتابعة'}
              </Button>
              <Button onClick={() => setDialogOpen(false)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
