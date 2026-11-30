'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { api, ApiError } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatShortDate } from '@/lib/utils';
import { Calendar, User, Tag, ArrowRight, Eye, FileQuestion, RefreshCw } from 'lucide-react';

interface BlogPostDetail {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  category?: string;
  tags: string[];
  coverImage?: string;
  author?: { fullName?: string };
  publishedAt?: string;
  createdAt?: string;
  views?: number;
}

const FALLBACK_COVER =
  'https://images.pexels.com/photos/1640770/pexels-photo-1640770.jpeg?w=1200';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ok'; post: BlogPostDetail }
  | { kind: 'notfound' }
  | { kind: 'error'; message: string };

export default function BlogPostPage() {
  const params = useParams();
  const slug = decodeURIComponent(String(params?.id || ''));
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setState({ kind: 'loading' });
    (async () => {
      try {
        const post = await api.get<BlogPostDetail>(`/blog/${encodeURIComponent(slug)}`, { auth: false });
        if (!cancelled) setState({ kind: 'ok', post });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setState({ kind: 'notfound' });
        } else {
          setState({
            kind: 'error',
            message: 'تعذر تحميل المقال. تأكد أن الخادم يعمل وحاول مجدداً.',
          });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reloadKey]);

  const post = state.kind === 'ok' ? state.post : null;
  const date = post ? (post.publishedAt || post.createdAt || '').slice(0, 10) : '';
  const paragraphs = post
    ? post.content.split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean)
    : [];

  return (
    <main className="min-h-screen bg-background">
      <Navbar variant="plain" />
      <div className="pt-20">
        <div className="container-custom py-12 max-w-4xl">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-orange-500 transition-colors mb-8"
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى المدونة
          </Link>

          {state.kind === 'loading' && (
            <div className="space-y-6" aria-busy="true">
              <div className="h-8 w-2/3 bg-secondary rounded-xl animate-pulse" />
              <div className="h-4 w-1/3 bg-secondary rounded-xl animate-pulse" />
              <div className="h-72 bg-secondary rounded-3xl animate-pulse" />
              <div className="space-y-3">
                <div className="h-4 bg-secondary rounded animate-pulse" />
                <div className="h-4 bg-secondary rounded animate-pulse" />
                <div className="h-4 w-5/6 bg-secondary rounded animate-pulse" />
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin inline-block" />
                جاري تحميل المقال...
              </p>
            </div>
          )}

          {state.kind === 'notfound' && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileQuestion className="w-8 h-8 text-orange-500" />
              </div>
              <h1 className="text-2xl font-black text-foreground mb-3">المقال غير موجود</h1>
              <p className="text-muted-foreground leading-relaxed mb-8 max-w-md mx-auto">
                لم نتمكن من العثور على هذا المقال — ربما تم حذفه أو تغيّر رابطه. تصفح أحدث المقالات من المدونة.
              </p>
              <Link href="/blog">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 px-8 font-semibold">
                  تصفح المدونة
                </Button>
              </Link>
            </div>
          )}

          {state.kind === 'error' && (
            <div className="text-center py-16">
              <h1 className="text-2xl font-black text-foreground mb-3">حدث خطأ أثناء التحميل</h1>
              <p className="text-muted-foreground leading-relaxed mb-8">{state.message}</p>
              <Button
                onClick={() => setReloadKey((k) => k + 1)}
                className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl h-12 px-8 font-semibold"
              >
                <RefreshCw className="w-4 h-4 ml-2" />
                إعادة المحاولة
              </Button>
            </div>
          )}

          {post && (
            <article>
              <div className="flex flex-wrap items-center gap-2 mb-5">
                {post.category && (
                  <Badge className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30">
                    {post.category}
                  </Badge>
                )}
                {Array.isArray(post.tags) &&
                  post.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      <Tag className="w-3 h-3 ml-1" />
                      {tag}
                    </Badge>
                  ))}
              </div>

              <h1 className="text-3xl md:text-4xl font-black text-foreground leading-snug mb-4">
                {post.title}
              </h1>

              {post.excerpt && (
                <p className="text-lg text-muted-foreground leading-relaxed mb-6">{post.excerpt}</p>
              )}

              <div className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground mb-8 pb-6 border-b border-border">
                <span className="flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  {post.author?.fullName || 'SASS-Coach'}
                </span>
                {date && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    {formatShortDate(date)}
                  </span>
                )}
                {typeof post.views === 'number' && (
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-4 h-4" />
                    {post.views} مشاهدة
                  </span>
                )}
              </div>

              <div className="rounded-3xl overflow-hidden mb-10">
                <img
                  src={post.coverImage || FALLBACK_COVER}
                  alt={post.title}
                  className="w-full h-72 md:h-96 object-cover"
                />
              </div>

              <div className="space-y-5">
                {paragraphs.map((p, i) => (
                  <p key={i} className="text-foreground/90 leading-loose text-base md:text-lg">
                    {p}
                  </p>
                ))}
              </div>

              <div className="mt-12 pt-8 border-t border-border">
                <Link href="/blog">
                  <Button variant="outline" className="rounded-xl h-11 px-6 font-semibold">
                    <ArrowRight className="w-4 h-4 ml-2" />
                    مقالات أخرى
                  </Button>
                </Link>
              </div>
            </article>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
