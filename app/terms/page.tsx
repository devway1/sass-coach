import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar variant="plain" />
      <div className="pt-24 pb-16">
        <div className="container-custom max-w-3xl">
          <h1 className="text-3xl font-black text-foreground mb-2">الشروط والأحكام</h1>
          <p className="text-muted-foreground text-sm mb-8">آخر تحديث: يناير 2026</p>

          <div className="space-y-8">
            {[
              {
                title: 'قبول الشروط',
                content: 'باستخدامك لمنصة SASS-Coach، فأنت توافق على هذه الشروط والأحكام. إذا لم توافق، يرجى عدم استخدام المنصة.',
              },
              {
                title: 'الخدمات المقدمة',
                content: 'توفر SASS-Coach خدمات التدريب الرياضي عبر الإنترنت تشمل: أنظمة غذائية مخصصة، برامج تدريبية، متابعة أسبوعية، ودعم مباشر. الخدمات مخصصة للأشخاص الأصحاء ولا تُغني عن الاستشارة الطبية.',
              },
              {
                title: 'الاشتراك والدفع',
                content: 'تُدفع رسوم الاشتراك مقدماً وفقاً للباقة المختارة. نوفر ضماناً لاسترداد المبلغ خلال 7 أيام من تاريخ الاشتراك. بعد هذه المدة، لا يمكن استرداد المبلغ إلا في حالات استثنائية.',
              },
              {
                title: 'مسؤوليات المستخدم',
                content: 'أنت مسؤول عن إعطاء معلومات صحيحة ودقيقة، الالتزام بالتوجيهات الطبية، الإبلاغ عن أي أعراض غير طبيعية، وعدم استخدام المنصة لأغراض ضارة.',
              },
              {
                title: 'إخلاء المسؤولية',
                content: 'المحتوى المقدم تعليمي وإرشادي فقط. لا تتحمل SASS-Coach مسؤولية أي إصابات ناتجة عن إساءة استخدام البرامج. استشر طبيبك قبل بدء أي برنامج تدريبي.',
              },
              {
                title: 'إنهاء الخدمة',
                content: 'يحق لنا إنهاء حسابك في حال انتهاك هذه الشروط. يحق لك إلغاء اشتراكك في أي وقت مع احترام سياسة الاسترداد.',
              },
            ].map((section, i) => (
              <div key={i}>
                <h2 className="text-lg font-bold text-foreground mb-3">{section.title}</h2>
                <p className="text-muted-foreground leading-relaxed">{section.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
