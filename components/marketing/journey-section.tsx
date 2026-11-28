import { CheckCircle2, ArrowDown } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'التسجيل',
    description: 'أنشئ حسابك واختر الباقة المناسبة لك',
    color: 'from-orange-500 to-orange-600',
    lightBg: 'bg-orange-50 dark:bg-orange-500/10',
    textColor: 'text-orange-500',
  },
  {
    number: '02',
    title: 'إدخال البيانات',
    description: 'أدخل بياناتك الجسمية وأهدافك وحالتك الصحية',
    color: 'from-blue-500 to-blue-600',
    lightBg: 'bg-blue-50 dark:bg-blue-500/10',
    textColor: 'text-blue-500',
  },
  {
    number: '03',
    title: 'تحليل البيانات',
    description: 'يقوم المدرب بتحليل بياناتك بشكل دقيق ومتكامل',
    color: 'from-teal-500 to-teal-600',
    lightBg: 'bg-teal-50 dark:bg-teal-500/10',
    textColor: 'text-teal-500',
  },
  {
    number: '04',
    title: 'استلام الخطة',
    description: 'تستلم نظامك الغذائي وبرنامجك التدريبي خلال 48 ساعة',
    color: 'from-green-500 to-green-600',
    lightBg: 'bg-green-50 dark:bg-green-500/10',
    textColor: 'text-green-500',
  },
  {
    number: '05',
    title: 'بدء المتابعة',
    description: 'متابعة أسبوعية مستمرة مع تعديلات دورية للخطة',
    color: 'from-amber-500 to-amber-600',
    lightBg: 'bg-amber-50 dark:bg-amber-500/10',
    textColor: 'text-amber-500',
  },
  {
    number: '06',
    title: 'تحقيق النتائج',
    description: 'شاهد تحولك الحقيقي وحقق هدفك المنشود',
    color: 'from-rose-500 to-rose-600',
    lightBg: 'bg-rose-50 dark:bg-rose-500/10',
    textColor: 'text-rose-500',
  },
];

export function JourneySection() {
  return (
    <section className="section-padding bg-secondary/20">
      <div className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            رحلتك معنا
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
            6 خطوات نحو جسمك المثالي
          </h2>
          <p className="text-muted-foreground">
            عملية بسيطة وواضحة توصلك لهدفك بأقل جهد وأعلى كفاءة
          </p>
        </div>

        <div className="relative">
          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {steps.map((step, index) => (
              <div key={index} className="relative group">
                <div className={`rounded-2xl p-6 ${step.lightBg} border border-transparent hover:border-current/20 transition-all duration-300 hover:shadow-lg hover:-translate-y-1`}>
                  {/* Step Number */}
                  <div
                    className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${step.color} text-white font-black text-lg mb-4 shadow-lg`}
                  >
                    {step.number}
                  </div>

                  {/* Arrow for flow */}
                  {index < steps.length - 1 && (
                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 z-10 md:hidden">
                      <ArrowDown className="w-5 h-5 text-muted-foreground" />
                    </div>
                  )}

                  <h3 className="font-bold text-foreground text-lg mb-2">{step.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{step.description}</p>

                  {/* Check mark for completed feeling */}
                  <div className={`mt-4 flex items-center gap-2 ${step.textColor} text-sm font-medium`}>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مضمون ومُتابَع</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-12">
          <a
            href="/register"
            className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-8 py-4 rounded-2xl shadow-xl shadow-orange-500/25 hover:shadow-orange-500/40 transition-all duration-300 hover:scale-105"
          >
            ابدأ رحلتك الآن
          </a>
        </div>
      </div>
    </section>
  );
}
