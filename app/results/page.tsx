'use client';

import { useState } from 'react';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { TrendingDown, TrendingUp, Calendar, Search, Filter, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const stories = [
  {
    id: 1,
    name: 'محمد العتيبي',
    beforeWeight: 105,
    afterWeight: 82,
    beforeFat: 32,
    afterFat: 16,
    duration: 20,
    goal: 'حرق الدهون',
    story: 'كنت أعاني من زيادة الوزن لسنوات. بعد 5 أشهر مع هذا البرنامج الرائع تغيرت حياتي كلياً. الآن أشعر بطاقة وحيوية لم أشعر بها من قبل.',
    beforeImage: 'https://images.pexels.com/photos/2811089/pexels-photo-2811089.jpeg?w=400',
    afterImage: 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=400',
    country: 'السعودية',
    featured: true,
  },
  {
    id: 2,
    name: 'سارة الأحمدي',
    beforeWeight: 78,
    afterWeight: 62,
    beforeFat: 28,
    afterFat: 18,
    duration: 16,
    goal: 'خسارة الوزن',
    story: 'لم أكن أصدق أن بإمكاني خسارة 16 كيلو في هذا الوقت القصير مع الحفاظ على العضلات. التغذية المخصصة غيّرت كل شيء.',
    beforeImage: 'https://images.pexels.com/photos/3768916/pexels-photo-3768916.jpeg?w=400',
    afterImage: 'https://images.pexels.com/photos/3757942/pexels-photo-3757942.jpeg?w=400',
    country: 'الكويت',
    featured: true,
  },
  {
    id: 3,
    name: 'عبدالله الزهراني',
    beforeWeight: 75,
    afterWeight: 88,
    beforeFat: 18,
    afterFat: 12,
    duration: 24,
    goal: 'بناء العضلات',
    story: 'كنت أتمرن لسنوات دون نتائج واضحة. مع البرنامج المخصص زاد وزني 13 كيلو من العضلات خلال 6 أشهر فقط.',
    beforeImage: 'https://images.pexels.com/photos/3490348/pexels-photo-3490348.jpeg?w=400',
    afterImage: 'https://images.pexels.com/photos/1229356/pexels-photo-1229356.jpeg?w=400',
    country: 'الإمارات',
    featured: false,
  },
  {
    id: 4,
    name: 'نورة الراشد',
    beforeWeight: 72,
    afterWeight: 58,
    beforeFat: 30,
    afterFat: 20,
    duration: 16,
    goal: 'حرق الدهون',
    story: 'بعد الولادة كنت أعاني من صعوبة في التخلص من الوزن الزائد. المتابعة والخطة المخصصة ساعدتني أعود لجسمي الطبيعي.',
    beforeImage: 'https://images.pexels.com/photos/3768916/pexels-photo-3768916.jpeg?w=400',
    afterImage: 'https://images.pexels.com/photos/3757942/pexels-photo-3757942.jpeg?w=400',
    country: 'البحرين',
    featured: false,
  },
  {
    id: 5,
    name: 'خالد المنصور',
    beforeWeight: 98,
    afterWeight: 78,
    beforeFat: 35,
    afterFat: 15,
    duration: 28,
    goal: 'حرق الدهون',
    story: 'تحدٍّ حقيقي لكن النتيجة تستحق. 20 كيلو في 7 أشهر مع تغيير كامل في نمط الحياة والتفكير.',
    beforeImage: 'https://images.pexels.com/photos/2811089/pexels-photo-2811089.jpeg?w=400',
    afterImage: 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=400',
    country: 'قطر',
    featured: false,
  },
  {
    id: 6,
    name: 'فاطمة العمري',
    beforeWeight: 68,
    afterWeight: 54,
    beforeFat: 27,
    afterFat: 17,
    duration: 12,
    goal: 'اللياقة',
    story: 'كنت أبحث عن تحسين لياقتي العامة لا مجرد خسارة وزن. هذا البرنامج أعطاني القوة والطاقة التي كنت أحلم بها.',
    beforeImage: 'https://images.pexels.com/photos/3768916/pexels-photo-3768916.jpeg?w=400',
    afterImage: 'https://images.pexels.com/photos/3757942/pexels-photo-3757942.jpeg?w=400',
    country: 'الأردن',
    featured: false,
  },
];

const filters = ['الكل', 'حرق الدهون', 'بناء العضلات', 'خسارة الوزن', 'اللياقة'];

export default function ResultsPage() {
  const [activeFilter, setActiveFilter] = useState('الكل');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = stories.filter((s) => {
    if (activeFilter !== 'الكل' && s.goal !== activeFilter) return false;
    if (searchQuery && !s.name.includes(searchQuery) && !s.country.includes(searchQuery)) return false;
    return true;
  });

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20">
        {/* Hero */}
        <section className="gradient-hero py-16">
          <div className="container-custom text-center">
            <p className="text-orange-400 font-semibold text-sm uppercase tracking-widest mb-3">نتائج حقيقية</p>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
              تحولات مذهلة لعملاء حقيقيين
            </h1>
            <p className="text-gray-300 max-w-lg mx-auto">
              نتائج موثقة بالصور والأرقام لعملاء غيّروا أجسامهم وحياتهم مع برنامجنا
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 max-w-sm mx-auto mt-10">
              {[
                { value: '+500', label: 'تحول ناجح' },
                { value: '-12 كجم', label: 'متوسط الخسارة' },
                { value: '98%', label: 'رضا العملاء' },
              ].map((stat, i) => (
                <div key={i}>
                  <div className="text-2xl font-black text-orange-400">{stat.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="container-custom py-12">
          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="ابحث باسم العميل أو الدولة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pr-10 pl-4 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto">
              <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
              {filters.map((f) => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all',
                    activeFilter === f
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                      : 'bg-secondary text-muted-foreground hover:text-foreground'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Featured Stories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {filtered.filter(s => s.featured).map((story) => (
              <div key={story.id} className="bg-card border border-border rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300">
                {/* Before/After */}
                <div className="relative h-72">
                  <div className="grid grid-cols-2 h-full">
                    <div className="relative">
                      <img src={story.beforeImage} alt="قبل" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40" />
                      <span className="absolute top-4 right-4 bg-black/70 text-white text-xs font-bold px-3 py-1.5 rounded-xl">قبل</span>
                      <div className="absolute bottom-4 right-4 text-white">
                        <div className="text-xl font-black">{story.beforeWeight} كجم</div>
                        <div className="text-xs opacity-80">{story.beforeFat}% دهون</div>
                      </div>
                    </div>
                    <div className="relative">
                      <img src={story.afterImage} alt="بعد" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/20" />
                      <span className="absolute top-4 left-4 bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl">بعد</span>
                      <div className="absolute bottom-4 left-4 text-white">
                        <div className="text-xl font-black">{story.afterWeight} كجم</div>
                        <div className="text-xs opacity-80">{story.afterFat}% دهون</div>
                      </div>
                    </div>
                    <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/50 z-10" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 bg-orange-500 text-white text-xs font-black px-2 py-1 rounded-lg shadow-xl">
                      -{Math.abs(story.afterWeight - story.beforeWeight)} كجم
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-black text-foreground text-lg">{story.name}</h3>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30 text-xs">
                        {story.goal}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{story.country}</span>
                    </div>
                  </div>

                  <p className="text-muted-foreground text-sm leading-relaxed mb-4">"{story.story}"</p>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
                    <div className="text-center">
                      <div className="text-lg font-black text-red-500">{story.beforeFat}%</div>
                      <div className="text-xs text-muted-foreground">دهون قبل</div>
                    </div>
                    <div className="text-center bg-green-50 dark:bg-green-500/10 rounded-xl p-2">
                      <div className="text-lg font-black text-green-600 dark:text-green-400">{story.afterFat}%</div>
                      <div className="text-xs text-muted-foreground">دهون بعد</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-black text-blue-500">{story.duration} أسبوع</div>
                      <div className="text-xs text-muted-foreground">مدة التحول</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Other Stories Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.filter(s => !s.featured).map((story) => (
              <div key={story.id} className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <div className="relative h-52">
                  <div className="grid grid-cols-2 h-full">
                    <div className="relative">
                      <img src={story.beforeImage} alt="قبل" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40" />
                      <span className="absolute top-3 right-3 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded-lg">قبل</span>
                    </div>
                    <div className="relative">
                      <img src={story.afterImage} alt="بعد" className="w-full h-full object-cover" />
                      <span className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-lg">بعد</span>
                    </div>
                    <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/50 z-10" />
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-foreground">{story.name}</span>
                    <Badge variant="secondary" className="text-xs">{story.goal}</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-red-500 font-bold">{story.beforeWeight} كجم</span>
                    <ArrowLeft className="w-3 h-3 text-muted-foreground" />
                    <span className="text-green-600 font-bold dark:text-green-400">{story.afterWeight} كجم</span>
                    <span className="text-muted-foreground text-xs mr-auto">{story.duration} أسبوع</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-16">
              <p className="text-muted-foreground">لا توجد نتائج مطابقة</p>
            </div>
          )}
        </div>

        {/* CTA */}
        <section className="bg-secondary/30 py-16">
          <div className="container-custom text-center">
            <h2 className="text-2xl md:text-3xl font-black text-foreground mb-3">
              أنت التالي في قائمة التحولات
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              انضم للمئات الذين غيّروا أجسامهم وحياتهم مع برنامجنا الاحترافي
            </p>
            <Link href="/register">
              <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-2xl px-8 py-6 text-base font-bold shadow-xl shadow-orange-500/25">
                ابدأ تحولك اليوم
              </Button>
            </Link>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
