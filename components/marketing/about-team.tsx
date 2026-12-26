'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';

interface CoachProfile {
  bio?: string | null;
  specializations?: string[];
  certifications?: string[];
  experienceYears?: number;
}

interface Coach {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  coachProfile?: CoachProfile | null;
}

// About-page team from the public GET /coaches endpoint — real coaches only.
// Hidden entirely if the API is unreachable; avatars are initials because the
// platform stores no coach photos (never a stock photo of a real person).
export function AboutTeam() {
  const [coaches, setCoaches] = useState<Coach[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<Coach[]>('/coaches', { auth: false });
        if (!cancelled && Array.isArray(data)) setCoaches(data);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (!coaches) {
    if (failed) return null;
    return (
      <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto" role="status" aria-label="جاري تحميل المدربين" aria-hidden="true">
        {[0,1].map((i)=>(<div key={i} className="space-y-4 rounded-3xl border border-border bg-card p-6 text-center"><Skeleton className="mx-auto h-28 w-28 rounded-2xl" /><Skeleton className="mx-auto h-5 w-36" /><Skeleton className="mx-auto h-4 w-48" /><Skeleton className="h-3.5 w-full" /><Skeleton className="mx-auto h-3.5 w-4/5" /></div>))}
      </div>
    );
  }
  if (coaches.length === 0) return null;

  return (
    <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
      {coaches.map((coach) => {
        const profile = coach.coachProfile ?? {};
        const specs = Array.isArray(profile.specializations) ? profile.specializations : [];
        const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
        const role = specs[0]
          ? `مدرب ${specs[0]}`
          : 'مدرب معتمد';
        const initials = coach.fullName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0])
          .join('');
        return (
          <div
            key={coach.id}
            className="bg-card border border-border rounded-3xl p-6 text-center hover:shadow-xl transition-all duration-300"
          >
            <Link href={`/coaches/${coach.id}`} aria-label={`الملف الكامل للمدرب ${coach.fullName}`} className="block w-28 h-28 rounded-2xl overflow-hidden mx-auto mb-4 shadow-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center transition-transform duration-300 hover:scale-[1.03]">
              {coach.avatarUrl ? (
                <img src={coach.avatarUrl} alt={coach.fullName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-white">{initials}</span>
              )}
            </Link>
            <h3 className="font-black text-foreground text-lg">
              <Link href={`/coaches/${coach.id}`} className="transition-colors hover:text-orange-500">{coach.fullName}</Link>
            </h3>
            <p className="text-orange-500 font-semibold text-sm mt-0.5 mb-3">
              {role}
              {profile.experienceYears != null ? ` · خبرة ${profile.experienceYears} سنوات` : ''}
            </p>
            {profile.bio && (
              <p className="text-muted-foreground text-sm mb-4 leading-relaxed">{profile.bio}</p>
            )}
            {certs.length > 0 && (
              <div className="flex flex-wrap gap-2 justify-center">
                {certs.map((cert, j) => (
                  <Badge key={j} variant="secondary" className="text-xs">{cert}</Badge>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
