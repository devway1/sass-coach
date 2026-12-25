'use client';
import dynamic from 'next/dynamic';
import { AdminLayout } from '@/components/dashboard/admin-layout';
import { DashboardPageSkeleton } from '@/components/dashboard/skeletons';

// Code-split the chart-heavy home (recharts) out of the route's first load.
const AdminDashboardHome = dynamic(
  () => import('@/components/dashboard/admin-dashboard-home').then((m) => m.AdminDashboardHome),
  { loading: () => <DashboardPageSkeleton variant="home" /> }
);

export default function Page() {
  return (
    <AdminLayout>
      <AdminDashboardHome />
    </AdminLayout>
  );
}
