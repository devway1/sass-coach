'use client';
import { LightboxImage } from '@/components/dashboard/image-lightbox';

/**
 * Admin: قصص النجاح — standalone page (fixes round, new list item 2).
 * Moved OUT of the blog page (which keeps articles only) into its own page
 * with its own sidebar link, keeping the full CRUD (create/edit/delete,
 * before/after photo uploads, publish + feature toggles) and adding:
 * search by client name + a three-state filter (الكل / المميزة / العادية).
 */
import { useEffect, useRef, useState } from 'react';
import { api, ApiError, uploadImage } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Edit, ImagePlus, Loader2, MoreVertical, Plus, Search, Star, Trash2 } from 'lucide-react';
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
} from '@/components/ui/dialog';

type StoryRow = {
  id: string;
  clientName: string;
  traineeId: string | null;
  beforePhoto: string;
  afterPhoto: string;
  beforeWeight: number | null;
  afterWeight: number | null;
  beforeBodyFat: number | null;
  afterBodyFat: number | null;
  durationWeeks: number | null;
  story: string;
  goal: string;
  isFeatured: boolean;
  isPublished: boolean;
};

type FeaturedFilter = 'all' | 'featured' | 'regular';

const FILTER_OPTIONS: { value: FeaturedFilter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'featured', label: 'المميزة' },
  { value: 'regular', label: 'العادية' },
];

export default function AdminStoriesPage() {
  const [stories, setStories] = useState<StoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState<FeaturedFilter>('all');
  const [storyDialogOpen, setStoryDialogOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<StoryRow | null>(null);
  const [storyDeleteTarget, setStoryDeleteTarget] = useState<StoryRow | null>(null);
  const [storyForm, setStoryForm] = useState({
    clientName: '', story: '', goal: '', beforeWeight: '', afterWeight: '',
    beforeBodyFat: '', afterBodyFat: '', durationWeeks: '', beforePhoto: '', afterPhoto: '',
    isFeatured: false, isPublished: true,
  });
  const [storyUploading, setStoryUploading] = useState<'before' | 'after' | null>(null);
  const storyBeforeRef = useRef<HTMLInputElement>(null);
  const storyAfterRef = useRef<HTMLInputElement>(null);

  const loadStories = async () => {
    try {
      const data = await api.get<any>('/stories/admin/all');
      const items = Array.isArray(data) ? data : data?.items || [];
      setStories(items.map((s: any) => ({
        id: s.id, clientName: s.clientName || '', traineeId: s.traineeId ?? null,
        beforePhoto: s.beforePhoto || '', afterPhoto: s.afterPhoto || '',
        beforeWeight: s.beforeWeight ?? null, afterWeight: s.afterWeight ?? null,
        beforeBodyFat: s.beforeBodyFat ?? null, afterBodyFat: s.afterBodyFat ?? null,
        durationWeeks: s.durationWeeks ?? null, story: s.story || '', goal: s.goal || '',
        isFeatured: !!s.isFeatured, isPublished: !!s.isPublished,
      })));
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStories(); }, []);

  const openStoryDialog = (story?: StoryRow) => {
    setEditingStory(story || null);
    setStoryForm(story ? {
      clientName: story.clientName, story: story.story, goal: story.goal,
      beforeWeight: story.beforeWeight != null ? String(story.beforeWeight) : '',
      afterWeight: story.afterWeight != null ? String(story.afterWeight) : '',
      beforeBodyFat: story.beforeBodyFat != null ? String(story.beforeBodyFat) : '',
      afterBodyFat: story.afterBodyFat != null ? String(story.afterBodyFat) : '',
      durationWeeks: story.durationWeeks != null ? String(story.durationWeeks) : '',
      beforePhoto: story.beforePhoto, afterPhoto: story.afterPhoto,
      isFeatured: story.isFeatured, isPublished: story.isPublished,
    } : {
      clientName: '', story: '', goal: '', beforeWeight: '', afterWeight: '',
      beforeBodyFat: '', afterBodyFat: '', durationWeeks: '', beforePhoto: '', afterPhoto: '',
      isFeatured: false, isPublished: true,
    });
    setStoryDialogOpen(true);
  };

  const handleStoryPhoto = async (which: 'before' | 'after', file: File | undefined) => {
    if (!file) return;
    setStoryUploading(which);
    try {
      const { url } = await uploadImage(file);
      setStoryForm((prev) => ({ ...prev, [which === 'before' ? 'beforePhoto' : 'afterPhoto']: url }));
      toast.success('تم رفع الصورة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر رفع الصورة');
    } finally {
      setStoryUploading(null);
    }
  };

  const saveStory = async () => {
    if (!storyForm.clientName.trim() || storyForm.clientName.trim().length < 2) { toast.error('اسم العميل مطلوب'); return; }
    if (!storyForm.story.trim()) { toast.error('نص قصة النجاح مطلوب'); return; }
    const numOrUndef = (v: string) => (v === '' ? undefined : Number(v));
    const payload: Record<string, any> = {
      clientName: storyForm.clientName.trim(),
      story: storyForm.story.trim(),
      goal: storyForm.goal.trim() || undefined,
      beforePhoto: storyForm.beforePhoto || undefined,
      afterPhoto: storyForm.afterPhoto || undefined,
      beforeWeight: numOrUndef(storyForm.beforeWeight),
      afterWeight: numOrUndef(storyForm.afterWeight),
      beforeBodyFat: numOrUndef(storyForm.beforeBodyFat),
      afterBodyFat: numOrUndef(storyForm.afterBodyFat),
      durationWeeks: storyForm.durationWeeks === '' ? undefined : Math.trunc(Number(storyForm.durationWeeks)),
      isFeatured: storyForm.isFeatured,
      isPublished: storyForm.isPublished,
    };
    try {
      if (editingStory) {
        await api.patch(`/stories/${editingStory.id}`, payload);
        toast.success('تم حفظ قصة النجاح');
      } else {
        await api.post('/stories', payload);
        toast.success('تم إنشاء قصة النجاح');
      }
      setStoryDialogOpen(false);
      await loadStories();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ القصة');
    }
  };

  const toggleStoryFlag = async (story: StoryRow, field: 'isPublished' | 'isFeatured') => {
    try {
      await api.patch(`/stories/${story.id}`, { [field]: !story[field] });
      setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, [field]: !s[field] } : s)));
      toast.success('تم التحديث');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر التحديث');
    }
  };

  const deleteStory = async () => {
    if (!storyDeleteTarget) return;
    try {
      await api.delete(`/stories/${storyDeleteTarget.id}`);
      setStories((prev) => prev.filter((s) => s.id !== storyDeleteTarget.id));
      toast.success('تم حذف قصة النجاح');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف القصة');
    }
    setStoryDeleteTarget(null);
  };

  const filteredStories = stories.filter((s) => {
    const matchesSearch = !searchQuery.trim() || s.clientName.includes(searchQuery.trim());
    const matchesFilter =
      featuredFilter === 'all' ? true :
      featuredFilter === 'featured' ? s.isFeatured :
      !s.isFeatured;
    return matchesSearch && matchesFilter;
  });

  const featuredCount = stories.filter((s) => s.isFeatured).length;
  const publishedCount = stories.filter((s) => s.isPublished).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Star className="w-6 h-6 text-orange-500" />
              قصص النجاح
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {stories.length} قصة — {featuredCount} مميزة — {publishedCount} منشورة. القصص المنشورة تظهر في الموقع العام وتلهم العملاء الجدد.
            </p>
            {loading && <div className="mt-2"><LoadingNote /></div>}
          </div>
          <Button onClick={() => openStoryDialog()} className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
            <Plus className="w-4 h-4 ml-2" /> قصة نجاح جديدة
          </Button>
        </div>

        {loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/10 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            تعذر تحميل قصص النجاح من الخادم — تحقق من الاتصال وحاول مجدداً.
          </div>
        )}

        {/* Search + featured filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="ابحث باسم العميل..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
            />
          </div>
          <div className="flex rounded-xl border border-border overflow-hidden shrink-0" role="group" aria-label="تصفية القصص">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFeaturedFilter(opt.value)}
                className={cn(
                  'px-4 py-2 text-sm font-semibold transition-colors',
                  featuredFilter === opt.value
                    ? 'bg-orange-500 text-white'
                    : 'bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stories grid */}
        {filteredStories.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl px-6 py-10 text-center text-muted-foreground">
            {loading ? 'جاري تحميل البيانات...' : stories.length === 0 ? 'لا توجد قصص نجاح بعد — أضف أول قصة.' : 'لا توجد قصص مطابقة للبحث أو الفلتر الحالي.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStories.map((s) => (
              <div key={s.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-foreground flex items-center gap-2 flex-wrap">
                      {s.clientName}
                      {s.isFeatured && <Badge className="bg-orange-500/20 text-orange-700 dark:text-orange-400">مميزة ⭐</Badge>}
                      <Badge className={s.isPublished ? 'bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-secondary text-muted-foreground'}>{s.isPublished ? 'منشورة' : 'مخفية'}</Badge>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {s.beforeWeight != null && s.afterWeight != null ? `${s.beforeWeight} ← ${s.afterWeight} كجم` : ''}
                      {s.durationWeeks != null ? ` · خلال ${s.durationWeeks} أسبوع` : ''}
                      {s.goal ? ` · الهدف: ${s.goal}` : ''}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="rounded-lg"><MoreVertical className="w-4 h-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={() => openStoryDialog(s)}><Edit className="w-4 h-4 ml-2" />تعديل</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toggleStoryFlag(s, 'isPublished')}>{s.isPublished ? 'إخفاء' : 'نشر'}</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toggleStoryFlag(s, 'isFeatured')}>{s.isFeatured ? 'إلغاء التمييز' : 'تمييز ⭐'}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" onClick={() => setStoryDeleteTarget(s)}><Trash2 className="w-4 h-4 ml-2" />حذف</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {(s.beforePhoto || s.afterPhoto) && (
                  <div className="grid grid-cols-2 gap-2">
                    {s.beforePhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <LightboxImage src={s.beforePhoto} alt="قبل" className="h-32 w-full object-cover rounded-lg border border-border" />
                    ) : <div className="h-32 rounded-lg bg-secondary/40 flex items-center justify-center text-xs text-muted-foreground">لا توجد صورة «قبل»</div>}
                    {s.afterPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <LightboxImage src={s.afterPhoto} alt="بعد" className="h-32 w-full object-cover rounded-lg border border-border" />
                    ) : <div className="h-32 rounded-lg bg-secondary/40 flex items-center justify-center text-xs text-muted-foreground">لا توجد صورة «بعد»</div>}
                  </div>
                )}
                <p className="text-sm text-muted-foreground line-clamp-3">{s.story}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Story create/edit dialog */}
      <Dialog open={storyDialogOpen} onOpenChange={setStoryDialogOpen}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingStory ? 'تعديل قصة النجاح' : 'قصة نجاح جديدة'}</DialogTitle>
            <DialogDescription>بيانات حقيقية فقط — القصة تظهر باسم العميل في الموقع العام.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>اسم العميل</Label>
                <Input value={storyForm.clientName} onChange={(e) => setStoryForm({ ...storyForm, clientName: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>الهدف</Label>
                <Input value={storyForm.goal} onChange={(e) => setStoryForm({ ...storyForm, goal: e.target.value })} placeholder="مثال: فقدان الوزن" className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>الوزن قبل (كجم)</Label>
                <Input type="number" value={storyForm.beforeWeight} onChange={(e) => setStoryForm({ ...storyForm, beforeWeight: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>الوزن بعد (كجم)</Label>
                <Input type="number" value={storyForm.afterWeight} onChange={(e) => setStoryForm({ ...storyForm, afterWeight: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>نسبة الدهون قبل %</Label>
                <Input type="number" value={storyForm.beforeBodyFat} onChange={(e) => setStoryForm({ ...storyForm, beforeBodyFat: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>نسبة الدهون بعد %</Label>
                <Input type="number" value={storyForm.afterBodyFat} onChange={(e) => setStoryForm({ ...storyForm, afterBodyFat: e.target.value })} className="rounded-lg" />
              </div>
              <div className="space-y-2">
                <Label>المدة (أسابيع)</Label>
                <Input type="number" value={storyForm.durationWeeks} onChange={(e) => setStoryForm({ ...storyForm, durationWeeks: e.target.value })} className="rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(['before', 'after'] as const).map((which) => (
                <div key={which} className="space-y-2">
                  <Label>صورة {which === 'before' ? '«قبل»' : '«بعد»'}</Label>
                  {(which === 'before' ? storyForm.beforePhoto : storyForm.afterPhoto) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <LightboxImage src={which === 'before' ? storyForm.beforePhoto : storyForm.afterPhoto} alt="صورة قصة النجاح" className="h-28 w-full object-cover rounded-lg border border-border" />
                  )}
                  <div className="flex gap-2">
                    <Input dir="ltr" placeholder="https://..." value={which === 'before' ? storyForm.beforePhoto : storyForm.afterPhoto} onChange={(e) => setStoryForm({ ...storyForm, [which === 'before' ? 'beforePhoto' : 'afterPhoto']: e.target.value })} className="rounded-lg flex-1" />
                    <input ref={which === 'before' ? storyBeforeRef : storyAfterRef} type="file" accept="image/*" aria-label="رفع صورة" className="hidden" onChange={(e) => handleStoryPhoto(which, e.target.files?.[0])} />
                    <Button type="button" variant="outline" className="rounded-lg shrink-0" disabled={storyUploading === which} onClick={() => (which === 'before' ? storyBeforeRef : storyAfterRef).current?.click()}>
                      {storyUploading === which ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <Label>نص القصة</Label>
              <textarea rows={5} value={storyForm.story} onChange={(e) => setStoryForm({ ...storyForm, story: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm leading-relaxed" />
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
              <Switch checked={storyForm.isPublished} onCheckedChange={(v) => setStoryForm({ ...storyForm, isPublished: v })} />
              <Label className="flex-1">منشورة في الموقع</Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
              <Switch checked={storyForm.isFeatured} onCheckedChange={(v) => setStoryForm({ ...storyForm, isFeatured: v })} />
              <Label className="flex-1">قصة مميزة ⭐</Label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={saveStory} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg">حفظ القصة</Button>
              <Button onClick={() => setStoryDialogOpen(false)} variant="outline" className="flex-1 rounded-lg">إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!storyDeleteTarget}
        title="حذف قصة النجاح"
        description={`هل أنت متأكد من حذف قصة «${storyDeleteTarget?.clientName || ''}»؟`}
        onCancel={() => setStoryDeleteTarget(null)}
        onConfirm={deleteStory}
      />
    </AdminLayout>
  );
}
