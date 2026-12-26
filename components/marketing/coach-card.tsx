'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Award, BadgeCheck, Briefcase, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store';
import { cn } from '@/lib/utils';

export interface PublicCoachProfile {
  bio?: string | null;
  specializations?: string[];
  certifications?: string[];
  experienceYears?: number | null;
  rating?: number | null;
  isAcceptingClients?: boolean;
}

export interface PublicCoach {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  coachProfile?: PublicCoachProfile | null;
  traineesCount?: number;
}

export function coachInitials(name: string) {
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]);
  // «أحمد المدرب» would render «أأ» — collapse same-base-letter initials to one.
  const base = (ch: string) => ch.replace(/[أإآ]/g, 'ا');
  if (letters.length === 2 && base(letters[0]) === base(letters[1])) return letters[0];
  return letters.join('');
}

export function coachRole(coach: PublicCoach) {
  const specs = coach.coachProfile?.specializations ?? [];
  return specs[0] ? `مدرب ${specs[0]}` : 'مدرب معتمد';
}

/**
 * Where «اشترك مع المدرب» leads, by session:
 * trainee → subscription wizard with the coach preselected (?coach=id is
 * already honored there); guest → register carrying the coach id, which the
 * register flow forwards to the same wizard after signup; coach/admin
 * accounts can't subscribe, so they land on pricing instead of a guard bounce.
 */
export function useCoachSubscribeHref(coachId: string) {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (isAuthenticated && user) {
    if (user.role === 'client') return `/dashboard/subscription?coach=${coachId}`;
    return '/pricing';
  }
  return `/register?coach=${coachId}`;
}

export function CoachAvatar({
  coach,
  className,
  textClassName,
}: {
  coach: PublicCoach;
  className?: string;
  textClassName?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = coach.avatarUrl && !imgFailed;
  return (
    <div
      className={cn(
        'flex items-center justify-center overflow-hidden bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg',
        className,
      )}
    >
      {showImg ? (
        // Real coach photo only; a failed load falls back to initials, never a broken image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coach.avatarUrl!}
          alt={coach.fullName}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className={cn('font-black text-white', textClassName)}>{coachInitials(coach.fullName)}</span>
      )}
    </div>
  );
}

export function CoachCard({ coach, index = 0 }: { coach: PublicCoach; index?: number }) {
  const profile = coach.coachProfile ?? {};
  const specs = Array.isArray(profile.specializations) ? profile.specializations : [];
  const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
  const rating = typeof profile.rating === 'number' && profile.rating > 0 ? profile.rating : null;
  const accepting = profile.isAcceptingClients !== false;
  const subscribeHref = useCoachSubscribeHref(coach.id);
  const detailHref = `/coaches/${coach.id}`;

  return (
    <article
      className="group flex animate-fade-in flex-col overflow-hidden rounded-3xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-xl hover:shadow-orange-500/5"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      {/* Ember header band — same warm-ink language as the inner-page heroes */}
      <div className="relative h-20 shrink-0 bg-[radial-gradient(ellipse_70%_120%_at_85%_-20%,hsl(17_96%_46%/0.35),transparent_60%),linear-gradient(160deg,#1d1712_0%,#121016_60%,#0d0c11_100%)]">
        {accepting ? (
          <span className="absolute end-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            يستقبل عملاء جدد
          </span>
        ) : (
          <span className="absolute end-4 top-4 inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-gray-300">
            مكتمل العدد حاليًا
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-6 pb-6">
        <Link href={detailHref} className="relative z-10 -mt-10 mb-3 block w-fit" aria-label={`الملف الكامل للمدرب ${coach.fullName}`}>
          <CoachAvatar
            coach={coach}
            className="h-20 w-20 rounded-2xl ring-4 ring-card transition-transform duration-300 group-hover:scale-[1.03]"
            textClassName="text-2xl"
          />
        </Link>

        <h3 className="text-lg font-black leading-snug text-foreground">
          <Link href={detailHref} className="transition-colors hover:text-orange-500">
            {coach.fullName}
          </Link>
        </h3>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-orange-500">
          <BadgeCheck className="h-4 w-4 shrink-0" />
          {coachRole(coach)}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
          {profile.experienceYears != null && profile.experienceYears > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-orange-500" />
              خبرة {profile.experienceYears} سنوات
            </span>
          )}
          {rating != null && (
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {rating.toLocaleString('ar-EG-u-nu-latn', { maximumFractionDigits: 1 })}
            </span>
          )}
          {certs.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-orange-500" />
              {certs.slice(0, 2).join(' · ')}
              {certs.length > 2 ? ` +${certs.length - 2}` : ''}
            </span>
          )}
        </div>

        {profile.bio && (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{profile.bio}</p>
        )}

        {specs.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {specs.slice(0, 3).map((spec) => (
              <Badge key={spec} variant="secondary" className="text-[11px] font-semibold">
                {spec}
              </Badge>
            ))}
            {specs.length > 3 && (
              <Badge variant="outline" className="text-[11px] font-semibold text-muted-foreground">
                +{specs.length - 3}
              </Badge>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-6">
          {accepting ? (
            <Button
              asChild
              className="h-11 flex-1 rounded-xl bg-orange-600 font-bold text-white shadow-lg shadow-orange-600/20 transition-colors hover:bg-orange-700"
            >
              <Link href={subscribeHref}>اشترك مع المدرب</Link>
            </Button>
          ) : (
            <Button disabled className="h-11 flex-1 rounded-xl font-bold">
              مكتمل العدد حاليًا
            </Button>
          )}
          <Button asChild variant="outline" className="h-11 rounded-xl font-bold">
            <Link href={detailHref}>الملف الكامل</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
