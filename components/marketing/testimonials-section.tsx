'use client';

import { useState } from 'react';
import { Star, Quote, ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const testimonials = [
  {
    name: 'محمد العتيبي',
    role: 'موظف - الرياض',
    image: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=100',
    rating: 5,
    review:
      'تجربة رائعة جداً! خسرت 23 كيلو في 5 أشهر بدون ما أحس بصعوبة. الخطة الغذائية مرنة جداً وتناسب حياتي اليومية. شكراً جزيلاً.',
    result: '-23 كجم',
    duration: '5 أشهر',
  },
  {
    name: 'سارة الأحمدي',
    role: 'طبيبة - جدة',
    image: 'https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?w=100',
    rating: 5,
    review:
      'أنا طبيبة وكنت متشككة في البداية، لكن النتائج تكلمت. المدرب محترف جداً ويفهم التغذية بشكل علمي دقيق. أنصح به بشدة.',
    result: '-16 كجم',
    duration: '4 أشهر',
  },
  {
    name: 'عبدالله الزهراني',
    role: 'مهندس - الدمام',
    image: 'https://images.pexels.com/photos/1547248/pexels-photo-1547248.jpeg?w=100',
    rating: 5,
    review:
      'كنت أتمرن لسنوات بدون نتيجة. مع هذا البرنامج تغير كل شيء. الجسم تغير تماماً والعضلات ظهرت بشكل واضح. ممتنن جداً.',
    result: '+8 كجم عضل',
    duration: '6 أشهر',
  },
  {
    name: 'نورة الراشد',
    role: 'معلمة - الكويت',
    image: 'https://images.pexels.com/photos/1121796/pexels-photo-1121796.jpeg?w=100',
    rating: 5,
    review:
      'الدعم المستمر والمتابعة الأسبوعية جعلتني ألتزم. ما كنت أتخيل إني أخسر 18 كيلو بهذه السرعة والجودة. شكراً من القلب.',
    result: '-18 كجم',
    duration: '4 أشهر',
  },
  {
    name: 'خالد المنصور',
    role: 'رجل أعمال - دبي',
    image: 'https://images.pexels.com/photos/1516680/pexels-photo-1516680.jpeg?w=100',
    rating: 5,
    review:
      'جربت مدربين كثيرين قبل هذا البرنامج. هذا الأفضل على الإطلاق. متابعة ممتازة والخطة مخصصة 100% لظروفي واحتياجاتي.',
    result: '-20 كجم',
    duration: '5 أشهر',
  },
  {
    name: 'فاطمة العمري',
    role: 'طالبة جامعية - المغرب',
    image: 'https://images.pexels.com/photos/3757942/pexels-photo-3757942.jpeg?w=100',
    rating: 5,
    review:
      'البرنامج غيّر حياتي كلها. ليس فقط الجسم، بل طريقة تفكيري في الغذاء والرياضة. الآن أشعر بطاقة وحيوية لم أشعر بها من قبل.',
    result: '-14 كجم',
    duration: '3 أشهر',
  },
];

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  const prev = () => setActiveIndex((i) => (i === 0 ? testimonials.length - 1 : i - 1));
  const next = () => setActiveIndex((i) => (i === testimonials.length - 1 ? 0 : i + 1));

  return (
    <section className="section-padding bg-secondary/20">
      <div className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            آراء العملاء
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
            ماذا يقول عملاؤنا
          </h2>
          <p className="text-muted-foreground">آراء حقيقية من عملاء حقيقيين حققوا نتائج مذهلة</p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
            >
              {/* Quote Icon */}
              <div className="w-8 h-8 bg-orange-50 dark:bg-orange-500/20 rounded-lg flex items-center justify-center mb-4">
                <Quote className="w-4 h-4 text-orange-500" />
              </div>

              {/* Review */}
              <p className="text-muted-foreground text-sm leading-relaxed mb-5">
                "{testimonial.review}"
              </p>

              {/* Result Badge */}
              <div className="flex items-center gap-2 mb-5">
                <span className="bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 text-xs font-bold px-3 py-1.5 rounded-xl border border-green-200 dark:border-green-500/20">
                  {testimonial.result}
                </span>
                <span className="bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-500/20">
                  {testimonial.duration}
                </span>
              </div>

              {/* Author */}
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-orange-200 dark:ring-orange-500/30">
                  <img
                    src={testimonial.image}
                    alt={testimonial.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <div className="font-bold text-foreground text-sm">{testimonial.name}</div>
                  <div className="text-xs text-muted-foreground">{testimonial.role}</div>
                </div>
                <div className="flex">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Overall Rating */}
        <div className="bg-card border border-border rounded-2xl p-8 text-center max-w-sm mx-auto">
          <div className="text-5xl font-black text-foreground mb-2">4.9</div>
          <div className="flex items-center justify-center gap-1 mb-2">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
            ))}
          </div>
          <div className="text-muted-foreground text-sm">بناءً على +500 تقييم حقيقي</div>
        </div>
      </div>
    </section>
  );
}
