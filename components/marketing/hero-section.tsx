'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Play,
  Star,
  Flame,
  TrendingDown,
  Dumbbell,
  Award,
  CheckCircle2,
} from 'lucide-react';

const heroStats = [
  { value: '+500', label: 'عميل محول' },
  { value: '98%', label: 'نسبة رضا العملاء' },
  { value: '+5', label: 'سنوات خبرة' },
];

const highlights = [
  'نظام غذائي مخصص 100%',
  'برنامج تدريبي احترافي',
  'متابعة أسبوعية مستمرة',
];

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Dark gradient background */}
      <div className="absolute inset-0 gradient-hero" />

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
          <div className="space-y-8">
            {/* Badge */}
            <div className="flex items-center gap-3">
              <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 hover:bg-orange-500/30 px-4 py-1.5 text-sm font-semibold rounded-full">
                <Flame className="w-3.5 h-3.5 ml-1.5" />
                المنصة الرائدة في التدريب الرياضي
              </Badge>
            </div>

            {/* Main Heading */}
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.15] tracking-tight">
                حوّل جسمك مع{' '}
                <span className="relative">
                  <span className="gradient-text">أفضل مدرب</span>
                  <span className="absolute -bottom-1 right-0 left-0 h-0.5 bg-gradient-to-l from-orange-500 to-transparent rounded-full" />
                </span>
                <br />
                في المنطقة
              </h1>
              <p className="text-lg text-gray-300 leading-relaxed max-w-md">
                خطة غذائية وتدريبية مخصصة لك بالكامل مع متابعة أسبوعية احترافية تضمن وصولك لهدفك
                في أقل وقت ممكن.
              </p>
            </div>

            {/* Highlights */}
            <ul className="space-y-3">
              {highlights.map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-gray-200 text-sm">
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
                  className="bg-orange-500 hover:bg-orange-400 text-white font-bold px-8 py-6 text-base rounded-2xl shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 transition-all duration-300 hover:scale-105 w-full sm:w-auto"
                >
                  ابدأ تحولك الآن
                  <ArrowLeft className="w-5 h-5 mr-2" />
                </Button>
              </Link>
              <Link href="/results">
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-transparent border-white/20 text-white hover:bg-white/10 hover:border-white/40 font-semibold px-8 py-6 text-base rounded-2xl backdrop-blur-sm transition-all duration-300 w-full sm:w-auto"
                >
                  <Play className="w-4 h-4 ml-2" />
                  شاهد نتائج العملاء
                </Button>
              </Link>
            </div>

            {/* Social Proof */}
            <div className="flex items-center gap-4 pt-2">
              <div className="flex -space-x-3 space-x-reverse">
                {[
                  'https://images.pexels.com/photos/1547248/pexels-photo-1547248.jpeg?w=100',
                  'https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?w=100',
                  'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=100',
                  'https://images.pexels.com/photos/1121796/pexels-photo-1121796.jpeg?w=100',
                ].map((src, i) => (
                  <div
                    key={i}
                    className="w-9 h-9 rounded-full border-2 border-gray-800 overflow-hidden"
                  >
                    <img src={src} alt="عميل" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-0.5">+500 عميل راضٍ</p>
              </div>
            </div>
          </div>

          {/* Right Content - Coach Image & Stats */}
          <div className="relative hidden lg:block">
            <div className="relative">
              {/* Main Image */}
              <div className="relative z-10 rounded-3xl overflow-hidden w-[420px] mx-auto">
                <img
                  src="https://images.pexels.com/photos/1229356/pexels-photo-1229356.jpeg?w=500"
                  alt="مدرب رياضي"
                  className="w-full h-[560px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              </div>

              {/* Glow effect */}
              <div className="absolute inset-0 bg-orange-500/20 rounded-3xl blur-3xl scale-95 -z-10" />

              {/* Floating Cards */}
              {/* Stats Card 1 */}
              <div className="absolute -right-8 top-20 glass rounded-2xl p-4 shadow-xl animate-float">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center">
                    <TrendingDown className="w-5 h-5 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">متوسط الخسارة</p>
                    <p className="font-bold text-white">-12 كجم</p>
                    <p className="text-xs text-green-400">في 3 أشهر</p>
                  </div>
                </div>
              </div>

              {/* Stats Card 2 */}
              <div className="absolute -left-8 bottom-32 glass rounded-2xl p-4 shadow-xl animate-float" style={{ animationDelay: '1.5s' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
                    <Dumbbell className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">عميل نشيط</p>
                    <p className="font-bold text-white">48 عميل</p>
                    <p className="text-xs text-green-400">هذا الشهر</p>
                  </div>
                </div>
              </div>

              {/* Badge Card */}
              <div className="absolute -right-4 bottom-20 glass rounded-2xl p-4 shadow-xl animate-float" style={{ animationDelay: '0.7s' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">تقييم العملاء</p>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Stats Bar */}
        <div className="mt-20 grid grid-cols-3 gap-8 border-t border-white/10 pt-10">
          {heroStats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-3xl md:text-4xl font-black text-white">{stat.value}</div>
              <div className="text-sm text-gray-400 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
        <div className="w-5 h-8 rounded-full border-2 border-white/30 flex items-start justify-center pt-1.5">
          <div className="w-1 h-2 bg-orange-400 rounded-full animate-pulse" />
        </div>
      </div>
    </section>
  );
}
