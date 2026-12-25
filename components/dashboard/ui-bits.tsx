'use client';

/**
 * Shared dashboard building blocks (redesign Phase 2).
 * One hierarchy for owner/coach/trainee: PageHeader → StatCard row →
 * SectionCards. Neutral surfaces; color lives in the icon chip and the
 * context line only — no rainbow-tinted cards.
 */
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div className="min-w-0">
        <h1 className="flex items-center gap-2.5 text-[22px] font-black leading-snug tracking-tight text-foreground sm:text-[28px]">
          {Icon && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </span>
          )}
          <span className="min-w-0">{title}</span>
        </h1>
        {description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 [&_button]:whitespace-nowrap [&_a]:whitespace-nowrap">{actions}</div>}
    </div>
  );
}

const TONES = {
  orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  green: 'bg-green-500/10 text-green-600 dark:text-green-400',
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
  red: 'bg-red-500/10 text-red-600 dark:text-red-400',
  neutral: 'bg-secondary text-muted-foreground',
} as const;

export type StatTone = keyof typeof TONES;

export function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
  context,
  tone = 'orange',
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  suffix?: string;
  context?: React.ReactNode;
  tone?: StatTone;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-snug text-muted-foreground">{label}</p>
          <p className="mt-1.5 whitespace-nowrap text-2xl font-black leading-none tabular-nums text-foreground sm:text-[28px]">
            {value}
            {suffix && <span className="ms-1 text-sm font-bold text-muted-foreground">{suffix}</span>}
          </p>
        </div>
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11', TONES[tone])}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {context && <p className="mt-auto pt-3 text-xs font-medium leading-relaxed text-muted-foreground">{context}</p>}
    </>
  );
  const cls =
    'flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-[box-shadow,transform,border-color] duration-200 ease-out-strong hover:border-primary/30';
  if (href) {
    return (
      <Link href={href} className={cn(cls, 'hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring')}>
        {body}
      </Link>
    );
  }
  return <div className={cls}>{body}</div>;
}

export function SectionCard({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('h-full min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6', className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-extrabold text-foreground">
            {Icon && <Icon className="h-5 w-5 text-primary" />}
            {title}
          </h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
