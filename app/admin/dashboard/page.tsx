import { AdminLayout } from '@/components/dashboard/admin-layout';
import { AdminDashboardHome } from '@/components/dashboard/admin-dashboard-home';

export default function AdminDashboardPage() {
  return (
    <AdminLayout>
      <AdminDashboardHome />
    </AdminLayout>
  );
}
