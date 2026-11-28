import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { FaqSection } from '@/components/marketing/faq-section';

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar variant="plain" />
      <div className="pt-24">
        <FaqSection />
      </div>
      <Footer />
    </main>
  );
}
