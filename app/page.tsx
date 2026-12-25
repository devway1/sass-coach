import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { HeroSection } from '@/components/marketing/hero-section';
import { StatsSection } from '@/components/marketing/stats-section';
import { ServicesSection } from '@/components/marketing/services-section';
import { AboutSection } from '@/components/marketing/about-section';
import { JourneySection } from '@/components/marketing/journey-section';
import { TransformationsSection } from '@/components/marketing/transformations-section';
import { TestimonialsSection } from '@/components/marketing/testimonials-section';
import { PricingSection } from '@/components/marketing/pricing-section';
import { FaqSection } from '@/components/marketing/faq-section';
import { CtaSection } from '@/components/marketing/cta-section';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar variant="home" />
      <HeroSection />
      <StatsSection />
      <ServicesSection />
      <AboutSection />
      <JourneySection />
      <TransformationsSection />
      <TestimonialsSection />
      <PricingSection />
      <FaqSection />
      <CtaSection />
      <Footer />
    </main>
  );
}
