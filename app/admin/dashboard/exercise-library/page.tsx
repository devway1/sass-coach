'use client';

import { AdminLayout } from '@/components/dashboard/admin-layout';
import { ExerciseLibraryManager } from '@/components/dashboard/exercise-library-manager';

export default function AdminExerciseLibraryPage() {
  return (
    <AdminLayout>
      <ExerciseLibraryManager />
    </AdminLayout>
  );
}
