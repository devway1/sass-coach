'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError, uploadImage } from '@/lib/api';
import { toast } from 'sonner';
import { ConfirmDeleteDialog, DemoBadge, LoadingNote } from '@/components/dashboard/api-feedback';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Search, Plus, MoreVertical, Eye, Edit, Trash2, ImagePlus, Loader2 } from 'lucide-react';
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
  coverImage: string;
  category: string;
  author: string;
  views: number;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
};

const fallbackPosts: BlogRow[] = [
  {
    id: 1,
    title: 'أفضل 5 تمارين لبناء العضلات',
    slug: 'best-5-exercises-muscle',
    coverImage: '',
    excerpt: 'اكتشف أفضل التمارين الفعالة لبناء عضلات قوية',
    category: 'تدريب',
    author: 'أحمد محمد',
    views: 1250,
    published: true,
    publishedAt: '2026-05-28',
    createdAt: '2026-05-25',
  },
  {
    id: 2,
    title: 'دليل التغذية الشامل للرياضيين',
    slug: 'complete-nutrition-guide',
    coverImage: '',
    excerpt: 'كل ما تحتاج لمعرفته عن التغذية السليمة',
    category: 'تغذية',
    author: 'فاطمة علي',
    views: 892,
    published: true,
    publishedAt: '2026-05-20',
    createdAt: '2026-05-18',
  },
  {
    id: 3,
    title: 'استراتيجيات فقدان الوزن المثبتة',
    slug: 'proven-weight-loss-strategies',
    coverImage: '',
    excerpt: 'تعرف على الطرق الفعالة والآمنة لفقدان الوزن',
    category: 'فقدان الوزن',
    author: 'محمود سالم',
    views: 2104,
    published: true,
    publishedAt: '2026-05-15',
    createdAt: '2026-05-10',
  },
  {
    id: 4,
    title: 'مبتدئ في عالم الرياضة؟ إليك خطتك',
    slug: 'beginner-fitness-plan',
    coverImage: '',
    excerpt: 'دليل شامل للمبتدئين في عالم اللياقة البدنية',
    category: 'مبتدئين',
    author: 'هناء أحمد',
    views: 0,
    published: false,
    publishedAt: null,
    createdAt: '2026-06-02',
  },
];

export default function AdminBlogPage() {
  const [blogPosts, setBlogPosts] = useState<BlogRow[]>(fallbackPosts);
  const [fromApi, setFromApi] = useState(false);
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
  });

  const openCreateDialog = () => {
    setEditingPost(null);
    setFormData({ title: '', category: 'تدريب', coverImage: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (post: BlogRow) => {
    setEditingPost(post);
    setFormData({ title: post.title, category: post.category, coverImage: post.coverImage || '' });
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
        if (!cancelled && items.length > 0) {
          setBlogPosts(items.map((post: any) => ({
            id: post.id,
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt || '',
            coverImage: post.coverImage || '',
            category: post.category || 'عام',
            author: post.author?.fullName || 'SASS-Coach',
            views: post.views ?? 0,
            published: !!post.isPublished,
            publishedAt: post.publishedAt ? String(post.publishedAt).slice(0, 10) : null,
            createdAt: (post.createdAt || '').slice(0, 10),
          })));
          setFromApi(true);
        }
      } catch { /* fallback demo data stays */ } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (fromApi) {
      try {
        await api.delete(`/blog/${deleteTarget.id}`);
        toast.success('تم حذف المقالة');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر حذف المقالة');
        setDeleteTarget(null);
        return;
      }
    }
    setBlogPosts((prev) => prev.filter((x) => x.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleTogglePublish = async (post: BlogRow) => {
    if (fromApi) {
      try {
        await api.patch(`/blog/${post.id}`, { isPublished: !post.published });
        toast.success(post.published ? 'تم إلغاء نشر المقالة' : 'تم نشر المقالة');
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر تحديث المقالة');
        return;
      }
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
    if (fromApi) {
      try {
        if (editingPost) {
          const updated = await api.patch<any>(`/blog/${editingPost.id}`, {
            title: formData.title,
            category: formData.category,
            coverImage: formData.coverImage || undefined,
          });
          setBlogPosts((prev) => prev.map((x) => (x.id === editingPost.id ? {
            ...x,
            title: updated.title ?? formData.title,
            category: updated.category || formData.category,
            coverImage: updated.coverImage ?? formData.coverImage,
          } : x)));
          toast.success('تم حفظ تعديلات المقالة');
        } else {
          const createdPost = await api.post<any>('/blog', {
            title: formData.title,
            category: formData.category,
            content: formData.title,
            excerpt: '',
            coverImage: formData.coverImage || undefined,
            isPublished: false,
          });
          setBlogPosts((prev) => [{
            id: createdPost.id, title: createdPost.title, slug: createdPost.slug,
            excerpt: createdPost.excerpt || '', coverImage: createdPost.coverImage || '',
            category: createdPost.category || 'عام',
            author: 'SASS-Coach', views: 0, published: !!createdPost.isPublished,
            publishedAt: null, createdAt: (createdPost.createdAt || '').slice(0, 10),
          }, ...prev]);
          toast.success('تم إنشاء المقالة كمسودة — أكمل محتواها من المحرر');
        }
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : 'تعذر حفظ المقالة');
        return;
      }
    } else if (editingPost) {
      // Demo mode: reflect the edit locally so the UI stays consistent.
      setBlogPosts((prev) => prev.map((x) => (x.id === editingPost.id
        ? { ...x, title: formData.title, category: formData.category, coverImage: formData.coverImage }
        : x)));
    }
    setFormData({ title: '', category: 'تدريب', coverImage: '' });
    setEditingPost(null);
    setIsDialogOpen(false);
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
            <div className="mt-2">{loading ? <LoadingNote /> : !fromApi && <DemoBadge />}</div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                <Plus className="w-4 h-4 ml-2" />
                مقالة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>{editingPost ? 'تعديل المقالة' : 'إنشاء مقالة جديدة'}</DialogTitle>
                <DialogDescription>
                  {editingPost ? 'عدّل بيانات المقالة وصورة غلافها' : 'قم بملء البيانات أدناه لإنشاء مقالة جديدة'}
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
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{totalViews.toLocaleString('ar-EG')}</p>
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
                    <td className="px-6 py-4 font-medium text-foreground">{post.views.toLocaleString('ar-EG')}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {post.published ? post.publishedAt : post.createdAt}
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
                          <DropdownMenuItem>
                            <Eye className="w-4 h-4 ml-2" />
                            عرض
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
      </div>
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
