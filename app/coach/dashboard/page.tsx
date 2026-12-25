'use client';
import dynamic from 'next/dynamic';
import { CoachLayout } from '@/components/dashboard/coach-layout';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';

// Code-split the chart-heavy home (recharts) out of the route's first load.
const CoachDashboardHome = dynamic(
  () => import('@/components/dashboard/coach-dashboard-home').then((m) => m.CoachDashboardHome),
  { loading: () => <DashboardPageSkeleton variant="home" /> }
);

export default function Page() {
  return (
    <CoachLayout>
      <CoachDashboardHome />
    </CoachLayout>
  );
}
