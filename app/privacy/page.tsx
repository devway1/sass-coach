import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar variant="plain" />
      <div className="pt-24 pb-16">
        <div className="container-custom max-w-3xl">
          <h1 className="text-3xl font-black text-foreground mb-2">سياسة الخصوصية</h1>
          <p className="text-muted-foreground text-sm mb-8">آخر تحديث: يناير 2026</p>

          <div className="prose prose-gray dark:prose-invert max-w-none space-y-8">
            {[
              {
                title: 'مقدمة',
                content: 'تلتزم SASS-Coach بحماية خصوصية مستخدميها. تصف هذه السياسة كيفية جمع معلوماتك الشخصية واستخدامها وحمايتها عند استخدام منصتنا.',
              },
              {
                title: 'المعلومات التي نجمعها',
                content: 'نجمع المعلومات التي تقدمها طوعياً عند التسجيل مثل: الاسم، البريد الإلكتروني، رقم الهاتف، البيانات الجسدية، الحالة الصحية. نجمع أيضاً بيانات الاستخدام مثل سجلات الدخول ونشاط التطبيق.',
              },
              {
                title: 'كيف نستخدم معلوماتك',
                content: 'نستخدم معلوماتك لتقديم الخدمات المطلوبة، تخصيص خططك الغذائية والتدريبية، التواصل معك بشأن برنامجك، تحسين خدماتنا، وإرسال إشعارات متعلقة ببرنامجك.',
              },
              {
                title: 'حماية البيانات الصحية',
                content: 'نتعامل مع بياناتك الصحية بأقصى درجات السرية. لا تُشارك هذه البيانات مع أي طرف ثالث دون موافقتك الصريحة، وتُخزن بتشفير عالي المستوى.',
              },
              {
                title: 'مشاركة المعلومات',
                content: 'لا نبيع معلوماتك الشخصية لأطراف ثالثة. قد نشارك معلومات مجهولة الهوية لأغراض إحصائية فقط. يمكن لمدربك المعين الوصول لبياناتك لتقديم الخدمة.',
              },
              {
                title: 'حقوقك',
                content: 'يحق لك الوصول إلى بياناتك، تصحيحها، حذفها، أو نقلها. يمكنك سحب موافقتك على المعالجة في أي وقت بالتواصل معنا عبر support@sass-coach.com',
              },
              {
                title: 'الاتصال بنا',
                content: 'إذا كان لديك أي استفسارات حول سياسة الخصوصية، تواصل معنا على: support@sass-coach.com',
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
