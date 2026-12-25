'use client';
import dynamic from 'next/dynamic';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';

// Code-split the chart-heavy home (recharts) out of the route's first load.
const ClientDashboardHome = dynamic(
  () => import('@/components/dashboard/client-dashboard-home').then((m) => m.ClientDashboardHome),
  { loading: () => <DashboardPageSkeleton variant="home" /> }
);

export default function Page() {
  return (
    <DashboardLayout>
      <ClientDashboardHome />
    </DashboardLayout>
  );
}
