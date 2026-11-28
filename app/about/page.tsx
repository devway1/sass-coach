import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { Badge } from '@/components/ui/badge';
import { Award, BookOpen, Users, Star, Target, Heart } from 'lucide-react';
import Link from 'next/link';

const values = [
  { icon: Target, title: 'التخصيص الكامل', desc: 'كل خطة تُصمم خصيصاً لك بناءً على جسمك وهدفك وظروفك', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
  { icon: Users, title: 'المتابعة المستمرة', desc: 'تواصل مباشر ومراجعة أسبوعية لضمان التقدم المستمر', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
  { icon: Heart, title: 'الرعاية الشاملة', desc: 'نهتم بصحتك النفسية والجسدية معاً لتحقيق أفضل النتائج', color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-500/10' },
  { icon: Award, title: 'الجودة العلمية', desc: 'خطط مبنية على أحدث الأبحاث العلمية في التغذية والتدريب', color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-500/10' },
];

const team = [
  {
    name: 'أحمد المدرب',
    role: 'المؤسس والمدرب الرئيسي',
    bio: 'مدرب رياضي معتمد بخبرة +5 سنوات في التغذية الرياضية وإعادة تشكيل الجسم',
    image: 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=400',
    certifications: ['NASM-CPT', 'PN Level 1', 'ISSA Sports Nutrition'],
  },
  {
    name: 'سلمى الغذائية',
    role: 'أخصائية تغذية',
    bio: 'أخصائية تغذية علاجية ورياضية بخبرة 4 سنوات في وضع أنظمة غذائية مخصصة',
    image: 'https://images.pexels.com/photos/3757942/pexels-photo-3757942.jpeg?w=400',
    certifications: ['RD - Registered Dietitian', 'ACE Sports Nutrition'],
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20">
        {/* Hero */}
        <section className="gradient-hero py-20">
          <div className="container-custom">
            <div className="max-w-2xl">
              <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 mb-4">
                من نحن
              </Badge>
              <h1 className="text-3xl md:text-5xl font-black text-white mb-4 leading-tight">
                نحن هنا لتحويل
                <br />
                <span className="text-orange-400">أجسامكم وحياتكم</span>
              </h1>
              <p className="text-gray-300 text-base leading-relaxed max-w-lg">
                SASS-Coach منصة متخصصة في التدريب الرياضي الاحترافي عبر الإنترنت. نؤمن بأن كل
                شخص يستحق وصولاً لتدريب احترافي مخصص يناسب جسمه وهدفه.
              </p>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="py-16 bg-background">
          <div className="container-custom">
            <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-2xl p-6">
                <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center mb-4">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-black text-foreground text-lg mb-3">رؤيتنا</h3>
                <p className="text-muted-foreground leading-relaxed">
                  أن يكون لكل شخص في العالم العربي وصول إلى تدريب احترافي مخصص يغير حياته ويبني
                  عادات صحية دائمة.
                </p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-6">
                <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center mb-4">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-black text-foreground text-lg mb-3">مهمتنا</h3>
                <p className="text-muted-foreground leading-relaxed">
                  تمكين كل عميل من الوصول لجسمه المثالي من خلال خطط مخصصة ومتابعة أسبوعية
                  احترافية تضمن أفضل النتائج.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="py-16 bg-secondary/30">
          <div className="container-custom">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-black text-foreground">قيمنا الأساسية</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
              {values.map((val, i) => (
                <div key={i} className={`rounded-2xl p-6 border border-border ${val.bg} text-center`}>
                  <div className={`w-12 h-12 rounded-xl ${val.bg} flex items-center justify-center mx-auto mb-4`}>
                    <val.icon className={`w-6 h-6 ${val.color}`} />
                  </div>
                  <h3 className="font-bold text-foreground mb-2">{val.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{val.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="py-16 bg-background">
          <div className="container-custom">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-black text-foreground mb-3">فريقنا المتخصص</h2>
              <p className="text-muted-foreground">خبراء متخصصون في التدريب والتغذية الرياضية</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
              {team.map((member, i) => (
                <div key={i} className="bg-card border border-border rounded-3xl p-6 text-center hover:shadow-xl transition-all duration-300">
                  <div className="w-28 h-28 rounded-2xl overflow-hidden mx-auto mb-4 shadow-lg">
                    <img src={member.image} alt={member.name} className="w-full h-full object-cover" />
                  </div>
                  <h3 className="font-black text-foreground text-lg">{member.name}</h3>
                  <p className="text-orange-500 font-semibold text-sm mt-0.5 mb-3">{member.role}</p>
                  <p className="text-muted-foreground text-sm mb-4 leading-relaxed">{member.bio}</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {member.certifications.map((cert, j) => (
                      <Badge key={j} variant="secondary" className="text-xs">{cert}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="py-16 gradient-hero">
          <div className="container-custom">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: '2020', label: 'سنة التأسيس' },
                { value: '+500', label: 'عميل ناجح' },
                { value: '12', label: 'مدرب متخصص' },
                { value: '15+', label: 'دولة عربية' },
              ].map((stat, i) => (
                <div key={i}>
                  <div className="text-3xl font-black text-orange-400 mb-1">{stat.value}</div>
                  <div className="text-gray-300 text-sm">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
