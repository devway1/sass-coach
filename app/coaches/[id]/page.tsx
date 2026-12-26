import type { Metadata } from 'next';
import { CoachDetailClient } from './coach-detail-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Per-coach title/description from the public whitelist endpoint; any failure
// falls back to the generic coaches metadata instead of breaking the page.
export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  try {
    const res = await fetch(`${API_URL}/coaches/${params.id}/public`, {
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const body = await res.json();
      const coach = body?.data ?? body;
      if (coach?.fullName) {
        const specs: string[] = coach.coachProfile?.specializations ?? [];
        const description =
          coach.coachProfile?.bio ||
          `تعرّف على ${coach.fullName}${specs.length ? ` — مدرب ${specs.join(' و')}` : ''} على منصة SASS-Coach وابدأ خطتك المخصصة.`;
        return {
          title: coach.fullName,
          description,
          openGraph: {
            title: `${coach.fullName} | SASS-Coach`,
            description,
            url: `https://sass-coach.vercel.app/coaches/${params.id}`,
          },
        };
      }
    }
  } catch {
    /* fall through to generic metadata */
  }
  return {
    title: 'ملف المدرب',
    description: 'تعرّف على مدربين SASS-Coach المعتمدين واختر المدرب المناسب لهدفك.',
  };
}

export default function CoachDetailPage({ params }: { params: { id: string } }) {
  return <CoachDetailClient coachId={params.id} />;
}
