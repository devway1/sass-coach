import type { Metadata } from 'next';
import { CoachesClient } from './coaches-client';

export const metadata: Metadata = {
  title: 'المدربين',
  description:
    'تعرّف على مدربين SASS-Coach المعتمدين: تخصصاتهم وخبراتهم وشهاداتهم، واختر المدرب المناسب لهدفك في بناء العضلات أو حرق الدهون أو التغذية الرياضية.',
  openGraph: {
    title: 'المدربين | SASS-Coach',
    description:
      'مدربون معتمدون بخبرات وتخصصات مختلفة — اختر من يناسب هدفك وابدأ خطة تدريب وتغذية مصممة لك.',
    url: 'https://sass-coach.vercel.app/coaches',
  },
};

export default function CoachesPage() {
  return <CoachesClient />;
}
