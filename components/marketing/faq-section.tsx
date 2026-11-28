'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    q: 'ما الفرق بين هذا البرنامج والبرامج الأخرى؟',
    a: 'برنامجنا يعتمد على التخصيص الكامل. كل خطة تُصمم خصيصاً لك بناءً على بياناتك وظروفك وأهدافك، مع متابعة أسبوعية مستمرة وتعديلات دورية لضمان أفضل النتائج.',
  },
  {
    q: 'كم من الوقت أحتاج لأرى نتائج ملموسة؟',
    a: 'معظم العملاء يلاحظون فرقاً في أول أسبوعين، والنتائج الواضحة تظهر خلال 4-6 أسابيع مع الالتزام بالخطة. النتائج تختلف حسب كل شخص وطبيعة جسمه.',
  },
  {
    q: 'هل يمكنني الاشتراك إذا كان لدي أمراض مزمنة؟',
    a: 'نعم، نأخذ بعين الاعتبار حالتك الصحية الكاملة عند تصميم الخطة. نطلب منك إخبارنا بجميع الحالات الصحية والأدوية، وإذا لزم الأمر نستشير طبيبك.',
  },
  {
    q: 'هل يمكنني التمرين في المنزل؟',
    a: 'بالتأكيد! نصمم برامج تدريب مخصصة سواء للجيم أو المنزل حسب الأدوات المتاحة لديك.',
  },
  {
    q: 'كيف يتم التواصل مع المدرب؟',
    a: 'من خلال نظام الرسائل المدمج في المنصة، يمكنك التواصل مع المدرب في أي وقت وإرسال أسئلتك وصورك وتلقي الردود والتغذية الراجعة.',
  },
  {
    q: 'هل يمكن تعديل الخطة الغذائية؟',
    a: 'نعم، يمكن تعديل الخطة أسبوعياً بناءً على تقدمك وظروفك. الخطة الاحترافية توفر تعديلات غير محدودة.',
  },
  {
    q: 'ما هي سياسة الاسترداد؟',
    a: 'نوفر ضماناً كاملاً لاسترداد المبلغ خلال 7 أيام من الاشتراك بدون أي شروط إذا لم تكن راضياً عن البرنامج.',
  },
  {
    q: 'هل البرنامج مناسب للمبتدئين؟',
    a: 'نعم تماماً! نصمم البرامج حسب مستواك سواء كنت مبتدئاً أو متقدماً. نبدأ من حيث أنت ونطور تدريجياً.',
  },
];

export function FaqSection() {
  return (
    <section className="section-padding bg-secondary/20">
      <div className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-orange-500 font-semibold text-sm uppercase tracking-widest mb-3">
            الأسئلة الشائعة
          </p>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
            كل ما تريد معرفته
          </h2>
          <p className="text-muted-foreground">
            إجابات على أكثر الأسئلة شيوعاً حول برنامجنا
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="bg-card border border-border rounded-2xl px-6 shadow-sm overflow-hidden"
              >
                <AccordionTrigger className="text-right font-semibold text-foreground hover:text-primary hover:no-underline py-5">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed pb-5 text-sm">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
