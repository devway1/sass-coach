'use client';

/**
 * Layout-matching skeleton presets (redesign Phase 1).
 * Built by composition from the shimmer Skeleton primitive so every page's
 * loading state mirrors its real layout — perceived performance, no CLS,
 * no primitive spinners, no stat cards flashing 0.
 */
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function PageHeaderSkeleton({ actions = true }: { actions?: boolean }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4" aria-hidden="true">
      <div className="space-y-2.5">
        <Skeleton className="h-8 w-52 max-w-[70vw] rounded-xl" />
        <Skeleton className="h-4 w-72 max-w-[70vw]" />
      </div>
      {actions && <Skeleton className="h-11 w-36 rounded-xl" />}
    </div>
  );
}

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2.5">
              <Skeleton className="h-3.5 w-24 max-w-full" />
              <Skeleton className="h-8 w-16 max-w-full rounded-lg" />
              <Skeleton className="h-3 w-28 max-w-full" />
            </div>
            <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm" aria-hidden="true">
      <div className="flex items-center gap-4 border-b border-border bg-muted/60 px-4 py-3.5">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className={cn('h-3.5', i === 0 ? 'w-32' : 'w-20')} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-border/60 px-4 py-4 last:border-0">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-40 max-w-[60%]" />
            <Skeleton className="h-3 w-28 max-w-[45%]" />
          </div>
          {Array.from({ length: Math.max(cols - 2, 1) }).map((_, i) => (
            <Skeleton key={i} className="hidden h-3.5 w-20 sm:block" />
          ))}
          <Skeleton className="h-8 w-16 shrink-0 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-3', className)} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="min-w-0 space-y-4 overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-3 w-24 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-9 flex-1 rounded-lg" />
            <Skeleton className="h-9 w-20 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="min-w-0 space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-48 max-w-[70%]" />
            <Skeleton className="h-3 w-64 max-w-[85%]" />
          </div>
          <Skeleton className="hidden h-6 w-16 shrink-0 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6', className)} aria-hidden="true">
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-5 w-40 max-w-[60%]" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
      <div className="flex h-56 items-end gap-3 sm:gap-5" dir="ltr">
        {[38, 55, 42, 68, 52, 80, 64, 92, 74, 100, 84, 96].map((h, i) => (
          <div key={i} className="skeleton-shimmer flex-1 rounded-t-lg" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

export function FormSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <div className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-hidden="true">
      <Skeleton className="h-6 w-48 max-w-full" />
      <div className="grid gap-5 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-28 max-w-full" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ))}
      </div>
      <Skeleton className="h-11 w-36 rounded-xl" />
    </div>
  );
}

/** Full dashboard-page loading composition: header + stats + content. */
export function DashboardPageSkeleton({ variant = 'table' }: { variant?: 'table' | 'cards' | 'home' | 'form' }) {
  return (
    <div className="min-w-0 space-y-6" role="status" aria-label="جاري تحميل الصفحة">
      <PageHeaderSkeleton />
      {variant === 'home' && (
        <>
          <StatCardsSkeleton />
          <div className="grid min-w-0 gap-4 xl:grid-cols-3">
            <ChartSkeleton className="xl:col-span-2" />
            <ListSkeleton rows={4} />
          </div>
        </>
      )}
      {variant === 'table' && (
        <>
          <StatCardsSkeleton />
          <TableSkeleton />
        </>
      )}
      {variant === 'cards' && <CardGridSkeleton />}
      {variant === 'form' && <FormSkeleton />}
    </div>
  );
}

/** Skeleton rows rendered inside an existing <tbody> while data loads. */
export function TableSkeletonRows({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} aria-hidden="true">
          <td colSpan={cols} className="px-4 py-3.5">
            <div className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40 max-w-[55%]" />
                <Skeleton className="h-3 w-28 max-w-[40%]" />
              </div>
              <Skeleton className="hidden h-3.5 w-24 sm:block" />
              <Skeleton className="hidden h-6 w-16 rounded-full md:block" />
              <Skeleton className="h-8 w-16 shrink-0 rounded-lg" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}
