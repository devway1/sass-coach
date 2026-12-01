'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, uploadImage } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { formatShortDate } from '@/lib/utils';
import { BookOpen, Search, Plus, MoreVertical, Eye, Edit, Trash2, ImagePlus, Loader2, Star } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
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

type BlogRow = {
  id: string | number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  author: string;
  views: number;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
};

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

export default function AdminBlogPage() {
  const [blogPosts, setBlogPosts] = useState<BlogRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<BlogRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogRow | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'تدريب',
    coverImage: '',
    excerpt: '',
    content: '',
  });

  // Success stories tab
  const [view, setView] = useState<'posts' | 'stories'>('posts');
  const [stories, setStories] = useState<StoryRow[]>([]);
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

  const openCreateDialog = () => {
    setEditingPost(null);
    setFormData({ title: '', category: 'تدريب', coverImage: '', excerpt: '', content: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (post: BlogRow) => {
    setEditingPost(post);
    setFormData({ title: post.title, category: post.category, coverImage: post.coverImage || '', excerpt: post.excerpt || '', content: post.content || '' });
    setIsDialogOpen(true);
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setCoverUploading(true);
    try {
      const { url } = await uploadImage(file);
      setFormData((prev) => ({ ...prev, coverImage: url }));
      toast.success('تم رفع صورة الغلاف');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر رفع صورة الغلاف');
    } finally {
      setCoverUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/blog/admin/all?limit=100');
        const items = data?.items || [];
        if (!cancelled) {
          setBlogPosts(items.map((post: any) => ({
            id: post.id,
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt || '',
            content: post.content || '',
            coverImage: post.coverImage || '',
            category: post.category || 'عام',
            author: post.author?.fullName || 'SASS-Coach',
            views: post.views ?? 0,
            published: !!post.isPublished,
            publishedAt: post.publishedAt ? String(post.publishedAt).slice(0, 10) : null,
            createdAt: (post.createdAt || '').slice(0, 10),
          })));
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/blog/${deleteTarget.id}`);
      toast.success('تم حذف المقالة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حذف المقالة');
      setDeleteTarget(null);
      return;
    }
    setBlogPosts((prev) => prev.filter((x) => x.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleTogglePublish = async (post: BlogRow) => {
    try {
      await api.patch(`/blog/${post.id}`, { isPublished: !post.published });
      toast.success(post.published ? 'تم إلغاء نشر المقالة' : 'تم نشر المقالة');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث المقالة');
      return;
    }
    setBlogPosts((prev) => prev.map((x) => (x.id === post.id ? { ...x, published: !x.published } : x)));
  };

  const filteredPosts = blogPosts.filter(post => {
    const matchesSearch = post.title.includes(searchQuery) || post.excerpt.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'published' ? post.published : !post.published);
    return matchesSearch && matchesStatus;
  });

  const publishedCount = blogPosts.filter(p => p.published).length;
  const draftCount = blogPosts.filter(p => !p.published).length;
  const totalViews = blogPosts.reduce((sum, p) => sum + p.views, 0);

  const handleAddPost = async () => {
    if (!formData.title.trim()) { toast.error('عنوان المقالة مطلوب'); return; }
    if (!formData.content.trim()) { toast.error('محتوى المقالة مطلوب — اكتب نص المقال كاملاً'); return; }
    try {
      if (editingPost) {
        const updated = await api.patch<any>(`/blog/${editingPost.id}`, {
          title: formData.title,
          category: formData.category,
          coverImage: formData.coverImage || undefined,
          excerpt: formData.excerpt.trim(),
          content: formData.content,
        });
        setBlogPosts((prev) => prev.map((x) => (x.id === editingPost.id ? {
          ...x,
          title: updated.title ?? formData.title,
          category: updated.category || formData.category,
          coverImage: updated.coverImage ?? formData.coverImage,
          excerpt: updated.excerpt ?? formData.excerpt,
          content: updated.content ?? formData.content,
        } : x)));
        toast.success('تم حفظ تعديلات المقالة');
      } else {
        const createdPost = await api.post<any>('/blog', {
          title: formData.title,
          category: formData.category,
          content: formData.content,
          excerpt: formData.excerpt.trim() || formData.content.trim().slice(0, 140),
          coverImage: formData.coverImage || undefined,
          isPublished: false,
        });
        setBlogPosts((prev) => [{
          id: createdPost.id, title: createdPost.title, slug: createdPost.slug,
          excerpt: createdPost.excerpt || '', content: createdPost.content || '', coverImage: createdPost.coverImage || '',
          category: createdPost.category || 'عام',
          author: createdPost.author?.fullName || 'SASS-Coach', views: 0, published: !!createdPost.isPublished,
          publishedAt: null, createdAt: (createdPost.createdAt || '').slice(0, 10),
        }, ...prev]);
        toast.success('تم إنشاء المقالة كمسودة — انشرها من قائمة الإجراءات عندما تجهز');
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ المقالة');
      return;
    }
    setFormData({ title: '', category: 'تدريب', coverImage: '', excerpt: '', content: '' });
    setEditingPost(null);
    setIsDialogOpen(false);
  };

  // ---- Success stories ----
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
    } catch { /* stories tab shows its empty state */ }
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-orange-500" />
              إدارة المدونة
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">عدد المقالات: {blogPosts.length}</p>
            {loading && <div className="mt-2"><LoadingNote /></div>}
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                مقالة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingPost ? 'تعديل المقالة' : 'إنشاء مقالة جديدة'}</DialogTitle>
                <DialogDescription>
                  {editingPost ? 'عدّل بيانات المقالة ومحتواها وصورة غلافها' : 'قم بملء البيانات أدناه لإنشاء مقالة جديدة'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="post-title" className="text-sm font-medium">عنوان المقالة</Label>
                  <Input
                    id="post-title"
                    placeholder="أدخل عنوان المقالة"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-sm font-medium">الفئة</Label>
                  <select
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-card text-foreground"
                  >
                    <option value="تدريب">تدريب</option>
                    <option value="تغذية">تغذية</option>
                    <option value="فقدان الوزن">فقدان الوزن</option>
                    <option value="صحة">صحة</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cover-image" className="text-sm font-medium">صورة الغلاف</Label>
                  {formData.coverImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={formData.coverImage} alt="غلاف المقالة" className="w-full h-40 object-cover rounded-lg border border-border" />
                  )}
                  <div className="flex gap-2">
                    <Input
                      id="cover-image"
                      placeholder="رابط صورة الغلاف https://..."
                      dir="ltr"
                      value={formData.coverImage}
                      onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                      className="rounded-lg flex-1"
                    />
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      aria-label="رفع صورة غلاف المقال"
                      className="hidden"
                      onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverUploading}
                      className="rounded-lg shrink-0"
                    >
                      {coverUploading ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <ImagePlus className="w-4 h-4 ml-1" />}
                      {coverUploading ? 'جاري الرفع...' : 'رفع صورة'}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">ارفع صورة من جهازك أو الصق رابطاً جاهزاً — سيظهر الغلاف في صفحة المدونة.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="post-excerpt" className="text-sm font-medium">ملخص المقالة (يظهر في قوائم المدونة)</Label>
                  <Input
                    id="post-excerpt"
                    placeholder="سطر أو سطران يلخصان المقالة"
                    value={formData.excerpt}
                    onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                    className="rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="post-content" className="text-sm font-medium">محتوى المقالة الكامل</Label>
                  <textarea
                    id="post-content"
                    rows={10}
                    placeholder="اكتب نص المقالة هنا — هذا ما يقرأه الزائر في صفحة المقالة"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm leading-relaxed"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleAddPost}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
                  >
                    {editingPost ? 'حفظ التعديلات' : 'إنشاء المقالة'}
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
            تعذر تحميل المقالات من الخادم — تحقق من الاتصال وحاول مجدداً.
          </div>
        )}

        {/* Tabs: posts / success stories */}
        <div className="flex gap-2">
          <Button variant={view === 'posts' ? 'default' : 'outline'} onClick={() => setView('posts')} className={view === 'posts' ? 'bg-orange-500 hover:bg-orange-600 text-white rounded-lg' : 'rounded-lg'}>
            <BookOpen className="w-4 h-4 ml-2" /> المقالات
          </Button>
          <Button variant={view === 'stories' ? 'default' : 'outline'} onClick={() => setView('stories')} className={view === 'stories' ? 'bg-orange-500 hover:bg-orange-600 text-white rounded-lg' : 'rounded-lg'}>
            <Star className="w-4 h-4 ml-2" /> قصص النجاح ({stories.length})
          </Button>
        </div>

        {view === 'posts' && (
        <>
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي المقالات</p>
            <p className="text-2xl font-black text-foreground">{blogPosts.length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">منشورة</p>
            <p className="text-2xl font-black text-green-600 dark:text-green-400">{publishedCount}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">مسودات</p>
            <p className="text-2xl font-black text-orange-600 dark:text-orange-400">{draftCount}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-muted-foreground text-xs mb-1">إجمالي المشاهدات</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{totalViews.toLocaleString('ar-EG-u-nu-latn')}</p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن مقالة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-4 pr-10 rounded-xl"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 rounded-xl border border-border bg-card text-foreground cursor-pointer"
          >
            <option value="all">جميع الحالات</option>
            <option value="published">منشورة</option>
            <option value="draft">مسودات</option>
          </select>
        </div>

        {/* Blog Posts Table */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">العنوان</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الفئة</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الكاتب</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">المشاهدات</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">التاريخ</th>
                  <th className="px-6 py-3 text-right font-semibold text-foreground">الحالة</th>
                  <th className="px-6 py-3 text-center font-semibold text-foreground">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPosts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-muted-foreground">
                      {loading ? 'جاري تحميل البيانات...' : loadError ? 'تعذر تحميل البيانات من الخادم' : 'لا توجد مقالات لعرضها'}
                    </td>
                  </tr>
                )}
                {filteredPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {post.coverImage && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={post.coverImage} alt="" className="w-12 h-12 rounded-lg object-cover border border-border shrink-0" />
                        )}
                        <div>
                          <p className="font-medium text-foreground">{post.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">{post.excerpt}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="secondary">{post.category}</Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{post.author}</td>
                    <td className="px-6 py-4 font-medium text-foreground">{post.views.toLocaleString('ar-EG-u-nu-latn')}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {formatShortDate(post.published ? post.publishedAt : post.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        className={
                          post.published
                            ? 'bg-green-500/20 text-green-700 dark:text-green-400'
                            : 'bg-orange-500/20 text-orange-700 dark:text-orange-400'
                        }
                      >
                        {post.published ? 'منشورة' : 'مسودة'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="rounded-lg">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuItem asChild>
                            <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">
                              <Eye className="w-4 h-4 ml-2" />
                              عرض
                            </a>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(post)}>
                            <Edit className="w-4 h-4 ml-2" />
                            تعديل
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleTogglePublish(post)}>
                            {post.published ? 'إلغاء النشر' : 'نشر المقالة'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(post)}>
                            <Trash2 className="w-4 h-4 ml-2" />
                            حذف
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
        )}

        {view === 'stories' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">قصص النجاح المنشورة تظهر في الموقع العام وتلهم العملاء الجدد.</p>
              <Button onClick={() => openStoryDialog()} className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" /> قصة نجاح جديدة
              </Button>
            </div>
            {stories.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl px-6 py-10 text-center text-muted-foreground">لا توجد قصص نجاح بعد — أضف أول قصة.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stories.map((s) => (
                  <div key={s.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-foreground flex items-center gap-2">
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
                          <img src={s.beforePhoto} alt="قبل" className="h-32 w-full object-cover rounded-lg border border-border" />
                        ) : <div className="h-32 rounded-lg bg-secondary/40 flex items-center justify-center text-xs text-muted-foreground">لا توجد صورة «قبل»</div>}
                        {s.afterPhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.afterPhoto} alt="بعد" className="h-32 w-full object-cover rounded-lg border border-border" />
                        ) : <div className="h-32 rounded-lg bg-secondary/40 flex items-center justify-center text-xs text-muted-foreground">لا توجد صورة «بعد»</div>}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground line-clamp-3">{s.story}</p>
                  </div>
                ))}
              </div>
            )}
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
                    <img src={which === 'before' ? storyForm.beforePhoto : storyForm.afterPhoto} alt="" className="h-28 w-full object-cover rounded-lg border border-border" />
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
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <Label>منشورة في الموقع</Label>
              <Switch checked={storyForm.isPublished} onCheckedChange={(v) => setStoryForm({ ...storyForm, isPublished: v })} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <Label>قصة مميزة ⭐</Label>
              <Switch checked={storyForm.isFeatured} onCheckedChange={(v) => setStoryForm({ ...storyForm, isFeatured: v })} />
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
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title="حذف المقالة"
        description={`هل أنت متأكد من حذف «${deleteTarget?.title || ''}»؟ لا يمكن التراجع عن هذا الإجراء.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
