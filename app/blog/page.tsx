'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { api } from '@/lib/api';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/dashboard/api-feedback';
import { formatShortDate } from '@/lib/utils';
import { Calendar, User, Tag, ArrowLeft, Search } from 'lucide-react';
import Link from 'next/link';

interface BlogCard {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  date: string;
  image: string;
  readTime: string;
  tags: string[];
  featured: boolean;
}

const PAGE_SIZE = 9;

function mapPost(post: any, i: number): BlogCard {
  return {
    id: post.slug || post.id,
    title: post.title,
    excerpt: post.excerpt || '',
    category: post.category || 'عام',
    author: post.author?.fullName || 'SASS-Coach',
    date: (post.publishedAt || post.createdAt || '').slice(0, 10),
    image: post.coverImage || '',
    readTime: `${Math.max(2, Math.round((post.content?.length || 600) / 600))} دقائق`,
    tags: Array.isArray(post.tags) ? post.tags : [],
    featured: i === 0,
  };
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogCard[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [allCategories, setAllCategories] = useState<string[]>(['الكل']);
  const [reloadKey, setReloadKey] = useState(0);

  const filtering = category !== 'الكل' || debouncedSearch.trim() !== '';

  // Category list comes from one unfiltered fetch so the buttons stay stable
  // while a filter is active (deriving them from filtered posts collapsed
  // the list to the selected category).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/blog?limit=100', { auth: false });
        const items = Array.isArray(data) ? data : data?.items;
        if (!cancelled && Array.isArray(items)) {
          const cats = Array.from(new Set(items.map((p: any) => p.category || 'عام'))) as string[];
          setAllCategories(['الكل', ...cats]);
        }
      } catch { /* categories fall back to «الكل» only */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // Debounced search → server-side ?search= (title/category match).
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchPage = async (pageNum: number, append: boolean) => {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(pageNum) });
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (category !== 'الكل') params.set('category', category);
    const data = await api.get<any>(`/blog?${params.toString()}`, { auth: false });
    const items = Array.isArray(data) ? data : data?.items;
    const mapped = Array.isArray(items) ? items.map((p: any, i: number) => mapPost(p, append ? -1 : i)) : [];
    setPosts((prev) => (append ? [...prev, ...mapped] : mapped));
    setPage(data?.page ?? pageNum);
    setPages(data?.pages ?? 1);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(false);
      try {
        await fetchPage(1, false);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, category, reloadKey]);

  const loadMore = async () => {
    if (loadingMore || page >= pages) return;
    setLoadingMore(true);
    try {
      await fetchPage(page + 1, true);
    } catch {
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const featured = !filtering ? posts.find((p) => p.featured) : undefined;
  const otherPosts = featured ? posts.filter((p) => p.id !== featured.id) : posts;
  const categories = allCategories;

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        {/* Header */}
        <section className="gradient-hero pt-36 pb-16">
          <div className="container-custom">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 mb-4">المدونة</Badge>
                <h1 className="text-3xl md:text-4xl font-black text-white mb-3">مقالات وتحقيقات رياضية</h1>
                <p className="text-gray-300 max-w-lg">
                  محتوى علمي متخصص في التغذية والتدريب والصحة لمساعدتك على اتخاذ قرارات صحيحة
                </p>
              </div>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                <input
                  type="text"
                  aria-label="ابحث في المقالات"
                  placeholder="ابحث في المقالات..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-11 pr-10 pl-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-orange-500/50 min-w-[250px]"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="container-custom py-12">
          {loading && posts.length === 0 && (
            <div className="mb-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="جاري تحميل المقالات" aria-hidden="true">
              {[0,1,2,3,4,5].map((i)=>(<div key={i} className="overflow-hidden rounded-2xl border border-border bg-card"><Skeleton className="h-48 w-full rounded-none" /><div className="space-y-3 p-5"><Skeleton className="h-4 w-24" /><Skeleton className="h-6 w-full" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-2/3" /></div></div>))}
            </div>
          )}
          {!loading && loadError && posts.length === 0 && (
            <div className="mb-8"><ErrorState title="تعذّر تحميل المقالات" description="حدثت مشكلة أثناء الاتصال بالخادم." onRetry={() => setReloadKey((k) => k + 1)} /></div>
          )}
          {!loading && !loadError && posts.length === 0 && (
            <div className="mb-8"><EmptyState title={filtering ? 'لا توجد مقالات مطابقة' : 'لا توجد مقالات منشورة بعد'} description={filtering ? 'جرّب كلمة أخرى أو اختر «الكل».' : 'ستظهر المقالات هنا فور نشرها.'} /></div>
          )}
          {/* Categories */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                aria-pressed={category === cat}
                className={
                  category === cat
                    ? 'px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all bg-orange-500 text-white'
                    : 'px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all bg-secondary text-muted-foreground hover:bg-orange-500 hover:text-white'
                }
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Featured Post */}
          {featured && (
            <div className="mb-10">
              <div className="grid md:grid-cols-2 gap-8 bg-card border border-border rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300">
                <div className="h-64 md:h-auto overflow-hidden bg-gradient-to-br from-orange-500/25 via-background to-orange-600/10">
                  {featured.image ? (
                    <img loading="lazy" decoding="async"
                      src={featured.image}
                      alt={featured.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : null}
                </div>
                <div className="p-8 flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30">
                      {featured.category}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">مقال مميز</Badge>
                  </div>
                  <h2 className="text-xl md:text-2xl font-black text-foreground mb-3 leading-snug">
                    {featured.title}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-5 text-sm">{featured.excerpt}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mb-5">
                    <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" />{featured.author}</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatShortDate(featured.date)}</span>
                    <span>{featured.readTime} قراءة</span>
                  </div>
                  <Link href={`/blog/${featured.id}`}>
                    <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl w-fit">
                      اقرأ المقال كاملاً
                      <ArrowLeft className="w-4 h-4 mr-2" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Posts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {otherPosts.map((post) => (
              <Link key={post.id} href={`/blog/${post.id}`}>
                <article className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 h-full flex flex-col">
                  <div className="h-48 overflow-hidden bg-gradient-to-br from-orange-500/25 via-background to-orange-600/10">
                    {post.image ? (
                      <img loading="lazy" decoding="async"
                        src={post.image}
                        alt={post.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : null}
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <Badge
                        variant="secondary"
                        className="text-xs font-medium"
                      >
                        {post.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{post.readTime} قراءة</span>
                    </div>
                    <h3 className="font-bold text-foreground leading-snug mb-2 text-base">{post.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed flex-1 line-clamp-2">{post.excerpt}</p>
                    <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {post.author}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatShortDate(post.date)}
                      </span>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>

          {/* Load More — real API pagination; hidden when everything is loaded */}
          {!loading && !loadError && page < pages && (
            <div className="text-center mt-10">
              <Button variant="outline" className="rounded-xl px-8 h-11 font-semibold" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'جاري التحميل...' : 'تحميل المزيد من المقالات'}
              </Button>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
