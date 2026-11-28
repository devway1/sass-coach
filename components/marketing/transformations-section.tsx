import Link from 'next/link';
import { ArrowLeft, TrendingDown, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const transformations = [
  {
    name: 'محمد العتيبي',
    beforeWeight: 105,
    afterWeight: 82,
    duration: 16,
    goal: 'حرق الدهون',
    beforeImage: 'https://images.pexels.com/photos/2811089/pexels-photo-2811089.jpeg?w=300',
    afterImage: 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=300',
  },
  {
    name: 'سارة الأحمدي',
    beforeWeight: 78,
    afterWeight: 62,
    duration: 12,
    goal: 'خسارة الوزن',
    beforeImage: 'https://images.pexels.com/photos/3768916/pexels-photo-3768916.jpeg?w=300',
    afterImage: 'https://images.pexels.com/photos/3757942/pexels-photo-3757942.jpeg?w=300',
  },
  {
    name: 'عبدالله الزهراني',
    beforeWeight: 75,
    afterWeight: 88,
    duration: 20,
    goal: 'بناء العضلات',
    beforeImage: 'https://images.pexels.com/photos/3490348/pexels-photo-3490348.jpeg?w=300',
    afterImage: 'https://images.pexels.com/photos/1229356/pexels-photo-1229356.jpeg?w=300',
  },
];

export function TransformationsSection() {
  return (
    <section className="section-padding bg-background">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
              قبل وبعد
            </p>
            <h2 className="text-3xl md:text-4xl font-black text-foreground">
              تحولات حقيقية لعملاء حقيقيين
            </h2>
          </div>
          <Link
            href="/results"
            className="flex items-center gap-2 text-orange-500 hover:text-orange-600 dark:text-orange-400 font-semibold transition-colors shrink-0"
          >
            مشاهدة جميع التحولات
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {transformations.map((item, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
            >
              {/* Before/After Images */}
              <div className="relative h-64 overflow-hidden">
                <div className="grid grid-cols-2 h-full">
                  <div className="relative overflow-hidden">
                    <img
                      src={item.beforeImage}
                      alt="قبل"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/40" />
                    <span className="absolute top-3 right-3 bg-black/70 text-white text-xs font-bold px-2 py-1 rounded-lg">
                      قبل
                    </span>
                  </div>
                  <div className="relative overflow-hidden">
                    <img
                      src={item.afterImage}
                      alt="بعد"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/20" />
                    <span className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
                      بعد
                    </span>
                  </div>
                  {/* Divider */}
                  <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/60 z-10" />
                </div>
              </div>

              {/* Info */}
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground">{item.name}</h3>
                  <Badge className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30 text-xs font-semibold">
                    {item.goal}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center bg-secondary/50 rounded-xl p-3">
                    <div className="text-xs text-muted-foreground mb-1">قبل</div>
                    <div className="font-bold text-foreground">{item.beforeWeight} كجم</div>
                  </div>
                  <div className="text-center bg-orange-50 dark:bg-orange-500/10 rounded-xl p-3">
                    <div className="text-xs text-muted-foreground mb-1">الفرق</div>
                    <div className="font-bold text-orange-500 flex items-center justify-center gap-1">
                      <TrendingDown className="w-3 h-3" />
                      {Math.abs(item.afterWeight - item.beforeWeight)}
                    </div>
                  </div>
                  <div className="text-center bg-green-50 dark:bg-green-500/10 rounded-xl p-3">
                    <div className="text-xs text-muted-foreground mb-1">بعد</div>
                    <div className="font-bold text-green-600 dark:text-green-400">
                      {item.afterWeight} كجم
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>مدة التحول: {item.duration} أسبوع</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
