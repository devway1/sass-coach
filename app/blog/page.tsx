'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { api } from '@/lib/api';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogCard[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>('/blog?limit=30', { auth: false });
        const items = Array.isArray(data) ? data : data?.items;
        if (!cancelled && Array.isArray(items) && items.length > 0) {
          setPosts(
            items.map((post: any, i: number) => {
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
              } as BlogCard;
            })
          );
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const featured = posts.find((p) => p.featured);
  const otherPosts = posts.filter((p) => !p.featured);
  const categories = ['الكل', ...Array.from(new Set(posts.map((p) => p.category)))];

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
                  className="h-11 pr-10 pl-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-orange-500/50 min-w-[250px]"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="container-custom py-12">
          {loading && (
            <p className="text-sm text-muted-foreground mb-6 flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin inline-block" />
              جاري تحميل أحدث المقالات...
            </p>
          )}
          {!loading && loadError && (
            <p className="text-sm text-destructive mb-6">تعذر تحميل المقالات من الخادم — حاول تحديث الصفحة.</p>
          )}
          {!loading && !loadError && posts.length === 0 && (
            <p className="text-sm text-muted-foreground mb-6">لا توجد مقالات منشورة بعد.</p>
          )}
          {/* Categories */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat}
                className="px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all bg-secondary text-muted-foreground hover:bg-orange-500 hover:text-white first:bg-orange-500 first:text-white"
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
                    <img
                      src={featured.image}
                      alt={featured.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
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
                    <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl w-fit">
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
                      <img
                        src={post.image}
                        alt={post.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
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

          {/* Load More */}
          <div className="text-center mt-10">
            <Button variant="outline" className="rounded-xl px-8 h-11 font-semibold">
              تحميل المزيد من المقالات
            </Button>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
