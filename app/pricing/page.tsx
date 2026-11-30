import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { PricingSection } from '@/components/marketing/pricing-section';

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div>
        {/* Header */}
        <section className="gradient-hero pt-36 pb-10">
          <div className="container-custom text-center">
            <p className="text-orange-400 font-semibold text-sm uppercase tracking-widest mb-3">
              الباقات والأسعار
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
              اختر الباقة المناسبة لهدفك
            </h1>
            <p className="text-gray-300 max-w-lg mx-auto">
              جميع الباقات تشمل خطة غذائية وتدريبية مخصصة مع متابعة أسبوعية من مدرب معتمد
            </p>
          </div>
        </section>

        {/* Real packages from GET /packages — no fallback pricing */}
        <PricingSection />
      </div>
      <Footer />
    </main>
  );
}
