import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { ClientDashboardHome } from '@/components/dashboard/client-dashboard-home';

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <ClientDashboardHome />
    </DashboardLayout>
  );
}
