'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { api } from '@/lib/api';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, User, Tag, ArrowLeft, Search } from 'lucide-react';
import Link from 'next/link';

const fallbackPosts = [
  {
    id: 1,
    title: 'كيف تحرق الدهون بشكل علمي وصحيح',
    excerpt: 'دليل شامل لحرق الدهون بطريقة علمية تضمن لك الحفاظ على العضلات مع أقصى خسارة في الدهون.',
    category: 'التغذية',
    author: 'أحمد المدرب',
    date: '2026-05-28',
    image: 'https://images.pexels.com/photos/1640770/pexels-photo-1640770.jpeg?w=600',
    readTime: '5 دقائق',
    tags: ['حرق دهون', 'تغذية', 'نظام غذائي'],
    featured: true,
  },
  {
    id: 2,
    title: 'أفضل تمارين لبناء صدر قوي ومتناسق',
    excerpt: 'تعرف على التمارين الأكثر فعالية لبناء عضلة الصدر مع التقنية الصحيحة لكل تمرين.',
    category: 'التدريب',
    author: 'أحمد المدرب',
    date: '2026-05-20',
    image: 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=600',
    readTime: '7 دقائق',
    tags: ['تمارين', 'صدر', 'تدريب'],
    featured: false,
  },
  {
    id: 3,
    title: 'البروتين: كم تحتاج يومياً لبناء العضلات',
    excerpt: 'الجواب العلمي الدقيق على سؤال: كم جرام بروتين أحتاج يومياً لأبني العضلات بفعالية؟',
    category: 'التغذية',
    author: 'سلمى الغذائية',
    date: '2026-05-15',
    image: 'https://images.pexels.com/photos/1640773/pexels-photo-1640773.jpeg?w=600',
    readTime: '4 دقائق',
    tags: ['بروتين', 'تغذية', 'بناء عضلات'],
    featured: false,
  },
  {
    id: 4,
    title: 'أهمية النوم في تحقيق أهدافك الرياضية',
    excerpt: 'لماذا النوم هو أهم عامل في التعافي وبناء العضلات وخسارة الدهون؟',
    category: 'الصحة العامة',
    author: 'أحمد المدرب',
    date: '2026-05-10',
    image: 'https://images.pexels.com/photos/3771069/pexels-photo-3771069.jpeg?w=600',
    readTime: '6 دقائق',
    tags: ['نوم', 'تعافي', 'صحة'],
    featured: false,
  },
  {
    id: 5,
    title: 'دليلك الكامل للمبتدئين في التدريب بالجيم',
    excerpt: 'كل ما تحتاج معرفته قبل أن تبدأ رحلتك في التدريب: من الأساسيات إلى الخطط.',
    category: 'التدريب',
    author: 'أحمد المدرب',
    date: '2026-05-05',
    image: 'https://images.pexels.com/photos/1229356/pexels-photo-1229356.jpeg?w=600',
    readTime: '10 دقائق',
    tags: ['مبتدئين', 'جيم', 'تدريب'],
    featured: false,
  },
  {
    id: 6,
    title: 'الكربوهيدرات ليست عدوك: كيف تستخدمها صحيح',
    excerpt: 'حقيقة الكربوهيدرات وكيف يمكنك الاستفادة منها لتحسين أدائك وخسارة الدهون.',
    category: 'التغذية',
    author: 'سلمى الغذائية',
    date: '2026-04-28',
    image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=600',
    readTime: '5 دقائق',
    tags: ['كربوهيدرات', 'تغذية'],
    featured: false,
  },
];

const categories = ['الكل', 'التغذية', 'التدريب', 'الصحة العامة', 'قصص نجاح'];

type BlogCard = (typeof fallbackPosts)[number];

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogCard[]>(fallbackPosts);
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
              const fb = fallbackPosts[i % fallbackPosts.length];
              return {
                id: post.slug || post.id,
                title: post.title,
                excerpt: post.excerpt || '',
                category: post.category || 'عام',
                author: post.author?.fullName || 'SASS-Coach',
                date: (post.publishedAt || post.createdAt || '').slice(0, 10),
                image: post.coverImage || fb.image,
                readTime: `${Math.max(2, Math.round((post.content?.length || 600) / 600))} دقائق`,
                tags: Array.isArray(post.tags) ? post.tags : [],
                featured: i === 0,
              } as BlogCard;
            })
          );
        }
      } catch {
        // API unavailable — static marketing posts remain as fallback content.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const featured = posts.find((p) => p.featured);
  const otherPosts = posts.filter((p) => !p.featured);

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20">
        {/* Header */}
        <section className="gradient-hero py-16">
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
                <div className="h-64 md:h-auto overflow-hidden">
                  <img
                    src={featured.image}
                    alt={featured.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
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
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{featured.date}</span>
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
                  <div className="h-48 overflow-hidden">
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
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
                        {post.date}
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
