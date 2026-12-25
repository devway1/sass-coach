import Link from 'next/link';
import { ArrowLeft, Flame } from 'lucide-react';

export function CtaSection() {
  return (
    <section className="section-padding bg-background">
      <div className="container-custom">
        <div className="relative rounded-3xl overflow-hidden">
          {/* Background — generated decorative arena image (no people) */}
          <img src="/generated/arena-dark.webp" alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/55" />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 20% 50%, rgba(249,115,22,0.2) 0%, transparent 50%),
                               radial-gradient(circle at 80% 50%, rgba(249,115,22,0.1) 0%, transparent 50%)`,
            }}
          />

          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
                               linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }}
          />

          {/* Content */}
          <div className="relative z-10 text-center py-20 px-8">
            {/* Icon */}
            <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-500/20 border border-orange-500/30 rounded-2xl mb-6">
              <Flame className="w-8 h-8 text-orange-400" />
            </div>

            <h2 className="text-3xl md:text-5xl font-black text-white mb-4 leading-[1.7]">
              ابدأ تحولك اليوم
              <br />
              <span className="text-orange-400">النتائج تنتظرك</span>
            </h2>
            <p className="text-gray-300 text-base md:text-lg max-w-lg mx-auto mb-8 leading-relaxed">
              انضم إلى متدربينا وابدأ رحلتك نحو هدفك مع برنامج احترافي متكامل ومتابعة أسبوعية
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <button className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white font-bold px-8 py-4 rounded-2xl shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 transition-all duration-300 hover:scale-105 text-base">
                  سجّل الآن مجاناً
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </Link>
              <Link href="/calculator">
                <button className="inline-flex items-center gap-2 border border-white/20 text-white hover:bg-white/10 hover:border-white/40 font-semibold px-8 py-4 rounded-2xl backdrop-blur-sm transition-all duration-300 text-base">
                  احسب سعراتك أولاً
                </button>
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-400">
              <span className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                لا يلزم بطاقة ائتمان
              </span>
              <span className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                ضمان استرداد 7 أيام
              </span>
              <span className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                إلغاء في أي وقت
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
