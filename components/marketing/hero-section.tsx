'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Play,
  Flame,
  Dumbbell,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { api } from '@/lib/api';

interface PlatformStats {
  traineesCount: number;
  coachesCount: number;
  successStoriesCount: number;
}

const highlights = [
  'نظام غذائي مخصص 100%',
  'برنامج تدريبي احترافي',
  'متابعة أسبوعية مستمرة',
];

export function HeroSection() {
  // Real platform counters from GET /stats. If the API is unreachable the
  // stats are hidden entirely — never replaced with invented numbers.
  const [stats, setStats] = useState<PlatformStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<PlatformStats>('/stats', { auth: false });
        if (!cancelled && data) setStats(data);
      } catch {
        if (!cancelled) setStats(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const heroStats = stats
    ? [
        { value: String(stats.traineesCount), label: 'متدرب مسجل' },
        { value: String(stats.coachesCount), label: 'مدرب محترف' },
        { value: String(stats.successStoriesCount), label: 'قصة نجاح' },
      ]
    : [];

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Generated atmospheric gym backgrounds (decorative, no people):
          warm light gym in light mode, dark arena in dark mode. */}
      <img src="/generated/gym-light.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover dark:hidden" />
      <img src="/generated/arena-dark.webp" alt="" aria-hidden="true" className="absolute inset-0 hidden h-full w-full object-cover dark:block" />
      <div className="absolute inset-0 bg-gradient-to-l from-background/95 via-background/90 to-background/70 dark:from-background/90 dark:via-background/70 dark:to-background/30" />
      {/* Bottom fade so the hero melts into the next section */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent" />

      {/* Pattern overlay */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, rgba(249,115,22,0.15) 0%, transparent 50%),
                           radial-gradient(circle at 75% 75%, rgba(249,115,22,0.1) 0%, transparent 50%)`,
        }}
      />

      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      <div className="container-custom relative z-10 py-32 md:py-40">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="animate-fade-up space-y-8">
            {/* Badge */}
            <div className="flex items-center gap-3">
              <Badge className="border-orange-500/30 bg-card/80 px-4 py-1.5 text-sm font-semibold text-orange-700 hover:bg-orange-500/25 dark:text-orange-400 rounded-full">
                <Flame className="w-3.5 h-3.5 ml-1.5" />
                المنصة الرائدة في التدريب الرياضي
              </Badge>
            </div>

            {/* Main Heading */}
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-foreground leading-[1.56] md:leading-[1.42] lg:leading-[1.33] tracking-tight">
                <span className="block">حوّل جسمك مع</span>
                <span className="block gradient-text">أفضل مدرب</span>
                <span className="block">في المنطقة</span>
              </h1>
              <p className="max-w-md text-lg font-medium leading-relaxed text-foreground/75">
                خطة غذائية وتدريبية مخصصة لك بالكامل مع متابعة أسبوعية احترافية تضمن وصولك لهدفك
                في أقل وقت ممكن.
              </p>
            </div>

            {/* Highlights */}
            <ul className="space-y-3">
              {highlights.map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-medium text-foreground/85">
                  <CheckCircle2 className="w-5 h-5 text-orange-400 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/register">
                <Button
                  size="lg"
                  className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-8 py-6 text-base rounded-2xl shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 transition-all duration-300 hover:scale-105 w-full sm:w-auto"
                >
                  ابدأ تحولك الآن
                  <ArrowLeft className="w-5 h-5 mr-2" />
                </Button>
              </Link>
              <Link href="/results">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full rounded-2xl border-border bg-card/70 px-8 py-6 text-base font-semibold text-foreground backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:bg-card sm:w-auto"
                >
                  <Play className="w-4 h-4 ml-2" />
                  شاهد نتائج العملاء
                </Button>
              </Link>
            </div>

          </div>

          {/* Right Content - Coach Image & Stats */}
          <div className="relative">
            <div className="relative w-full max-w-[420px] mx-auto lg:max-w-none">
              {/* Main Image */}
              <div className="relative z-10 rounded-3xl overflow-hidden w-full max-w-[420px] mx-auto">
                <img
                  src="/hero-coach.webp"
                  alt="مدرب رياضي"
                  className="w-full h-[460px] lg:h-[560px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              </div>

              {/* Glow effect */}
              <div className="absolute inset-0 bg-orange-500/20 rounded-3xl blur-3xl scale-95 -z-10" />

              {/* Floating Cards — real counters from GET /stats only */}
              {stats && (
                <div className="absolute right-3 top-16 z-20 glass rounded-2xl p-4 shadow-xl animate-float">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center">
                      <Award className="w-5 h-5 text-orange-400" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">قصص نجاح</p>
                      <p className="font-bold text-white">{stats.successStoriesCount} قصة</p>
                      <p className="text-xs text-green-400">نتائج حقيقية موثقة</p>
                    </div>
                  </div>
                </div>
              )}

              {stats && (
                <div className="absolute left-3 bottom-24 z-20 glass rounded-2xl p-4 shadow-xl animate-float" style={{ animationDelay: '1.5s' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
                      <Dumbbell className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">متدرب مسجل</p>
                      <p className="font-bold text-white">{stats.traineesCount} متدرب</p>
                      <p className="text-xs text-green-400">على المنصة</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Stats Bar — real counters; hidden entirely if /stats fails */}
        {stats && (
          <div className="mt-20 grid grid-cols-3 gap-8 border-t border-border pt-10">
            {heroStats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl font-black tabular-nums text-foreground md:text-4xl">{stat.value}</div>
                <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
        <div className="w-5 h-8 rounded-full border-2 border-foreground/30 flex items-start justify-center pt-1.5">
          <div className="w-1 h-2 bg-orange-400 rounded-full animate-pulse" />
        </div>
      </div>
    </section>
  );
}
