import { Award, BookOpen, Users, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const certifications = [
  'NASM Certified Personal Trainer',
  'Precision Nutrition Level 1',
  'ISSA Sports Nutrition',
  'ACE Fitness Nutrition Specialist',
];

const achievements = [
  { icon: Users, value: '+500', label: 'عميل محول' },
  { icon: Star, value: '4.9/5', label: 'متوسط التقييم' },
  { icon: BookOpen, value: '+50', label: 'مقالة متخصصة' },
  { icon: Award, value: '8', label: 'شهادة دولية' },
];

export function AboutSection() {
  return (
    <section className="section-padding bg-background">
      <div className="container-custom">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Image Side */}
          <div className="relative order-2 lg:order-1">
            <div className="relative w-full max-w-[420px] mx-auto">
              {/* Main Coach Image */}
              <div className="rounded-3xl overflow-hidden shadow-2xl">
                <img
                  src="https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=500"
                  alt="المدرب"
                  className="w-full h-[500px] object-cover"
                />
              </div>

              {/* Experience Badge */}
              <div className="absolute -bottom-6 -right-6 bg-orange-500 text-white rounded-2xl p-5 shadow-xl shadow-orange-500/30">
                <div className="text-3xl font-black">5+</div>
                <div className="text-sm font-semibold opacity-90">سنوات خبرة</div>
              </div>

              {/* Rating Badge */}
              <div className="absolute -top-4 -left-4 bg-card border border-border rounded-2xl p-4 shadow-xl">
                <div className="flex items-center gap-2">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <span className="font-bold text-foreground">4.9</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">تقييم العملاء</p>
              </div>
            </div>

            {/* Decorative elements */}
            <div className="absolute inset-0 bg-orange-500/10 rounded-3xl -z-10 scale-105 blur-xl" />
          </div>

          {/* Content Side */}
          <div className="space-y-8 order-1 lg:order-2">
            <div>
              <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
                تعرف على مدربك
              </p>
              <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
                أنا هنا لأحوّل رحلتك الرياضية
              </h2>
              <div className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  مدرب رياضي متخصص في التغذية الرياضية وإعادة تشكيل الجسم مع خبرة تتجاوز 5 سنوات
                  في مساعدة المئات من العملاء للوصول لأجسامهم المثالية.
                </p>
                <p>
                  أؤمن بأن كل جسم فريد ويحتاج خطة مخصصة بالكامل. لذلك أصمم كل برنامج وفق
                  احتياجاتك وأهدافك وظروفك الخاصة، مع متابعة أسبوعية مستمرة لضمان أفضل النتائج.
                </p>
              </div>
            </div>

            {/* Certifications */}
            <div>
              <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-orange-500" />
                الشهادات والمؤهلات
              </h3>
              <div className="flex flex-wrap gap-2">
                {certifications.map((cert, i) => (
                  <Badge
                    key={i}
                    variant="secondary"
                    className="text-xs font-medium px-3 py-1.5 rounded-xl"
                  >
                    {cert}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              {achievements.map((item, i) => (
                <div key={i} className="bg-secondary/50 rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-50 dark:bg-orange-500/20 rounded-xl flex items-center justify-center shrink-0">
                    <item.icon className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <div className="font-black text-xl text-foreground">{item.value}</div>
                    <div className="text-xs text-muted-foreground">{item.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Vision & Mission */}
            <div className="space-y-4">
              <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-500/20 rounded-2xl p-5">
                <h4 className="font-bold text-orange-600 dark:text-orange-400 mb-2">رؤيتي</h4>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  أن يكون لكل شخص وصول إلى تدريب احترافي مخصص يغير حياته ويبني عادات صحية دائمة.
                </p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-5">
                <h4 className="font-bold text-blue-600 dark:text-blue-400 mb-2">مهمتي</h4>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  تمكين كل عميل من الوصول لجسمه المثالي من خلال خطط مخصصة ومتابعة أسبوعية
                  احترافية.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
