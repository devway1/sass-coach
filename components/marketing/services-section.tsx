import {
  Utensils,
  Dumbbell,
  MessageCircle,
  Camera,
  HeadphonesIcon,
  RefreshCw,
  BarChart3,
  Trophy,
} from 'lucide-react';

const services = [
  {
    icon: Utensils,
    title: 'نظام غذائي مخصص',
    description: 'خطة غذائية مصممة خصيصاً لجسمك وأهدافك مع بدائل متعددة لتناسب ذوقك',
    color: 'text-orange-500',
    bg: 'bg-orange-50 dark:bg-orange-500/10',
    border: 'border-orange-100 dark:border-orange-500/20',
  },
  {
    icon: Dumbbell,
    title: 'برنامج تدريبي احترافي',
    description: 'برنامج تدريبي متكامل مع فيديوهات التنفيذ وتعليمات دقيقة لكل تمرين',
    color: 'text-blue-500',
    bg: 'bg-blue-50 dark:bg-blue-500/10',
    border: 'border-blue-100 dark:border-blue-500/20',
  },
  {
    icon: BarChart3,
    title: 'متابعة أسبوعية',
    description: 'مراجعة أسبوعية شاملة للوزن والقياسات والصور مع تقييم دقيق للتقدم',
    color: 'text-green-500',
    bg: 'bg-green-50 dark:bg-green-500/10',
    border: 'border-green-100 dark:border-green-500/20',
  },
  {
    icon: Camera,
    title: 'مراجعة صور التقدم',
    description: 'تحليل احترافي لصورك لمتابعة التغيرات في التكوين الجسمي بشكل دقيق',
    color: 'text-purple-500',
    bg: 'bg-purple-50 dark:bg-purple-500/10',
    border: 'border-purple-100 dark:border-purple-500/20',
  },
  {
    icon: MessageCircle,
    title: 'دعم مباشر',
    description: 'تواصل مباشر مع المدرب في أي وقت للإجابة على استفساراتك ومساعدتك',
    color: 'text-teal-500',
    bg: 'bg-teal-50 dark:bg-teal-500/10',
    border: 'border-teal-100 dark:border-teal-500/20',
  },
  {
    icon: RefreshCw,
    title: 'تعديلات مستمرة',
    description: 'تعديل الخطة الغذائية والتدريبية أسبوعياً بناءً على تقدمك وظروفك',
    color: 'text-amber-500',
    bg: 'bg-amber-50 dark:bg-amber-500/10',
    border: 'border-amber-100 dark:border-amber-500/20',
  },
  {
    icon: HeadphonesIcon,
    title: 'دعم نفسي وتحفيزي',
    description: 'دعم معنوي مستمر للحفاظ على الدافعية والالتزام طوال رحلتك',
    color: 'text-rose-500',
    bg: 'bg-rose-50 dark:bg-rose-500/10',
    border: 'border-rose-100 dark:border-rose-500/20',
  },
  {
    icon: Trophy,
    title: 'نظام المكافآت',
    description: 'نقاط وشارات إنجاز وتحديات أسبوعية لتحفيزك والاحتفال بكل إنجاز',
    color: 'text-yellow-500',
    bg: 'bg-yellow-50 dark:bg-yellow-500/10',
    border: 'border-yellow-100 dark:border-yellow-500/20',
  },
];

export function ServicesSection() {
  return (
    <section className="section-padding bg-secondary/30">
      <div className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            ماذا ستحصل
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
            كل ما تحتاجه لتحول جسمك
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            منظومة متكاملة من الخدمات المصممة لضمان وصولك لهدفك بأسرع وقت وبأعلى كفاءة ممكنة
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((service, index) => (
            <div
              key={index}
              className={`rounded-2xl p-6 border ${service.bg} ${service.border} hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group`}
            >
              <div
                className={`w-12 h-12 rounded-xl ${service.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
              >
                <service.icon className={`w-6 h-6 ${service.color}`} />
              </div>
              <h3 className="font-bold text-foreground mb-2 text-base">{service.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{service.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
