import { CoachLayout } from '@/components/dashboard/coach-layout';
import { CoachDashboardHome } from '@/components/dashboard/coach-dashboard-home';

export default function CoachDashboardPage() {
  return (
    <CoachLayout>
      <CoachDashboardHome />
    </CoachLayout>
  );
}
