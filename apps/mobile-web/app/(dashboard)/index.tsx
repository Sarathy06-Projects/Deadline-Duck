import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { DashboardOverview } from '@/features/dashboard/DashboardOverview';

export default function DashboardOverviewScreen() {
  return (
    <ResponsiveShell title="Today">
      <DashboardOverview />
    </ResponsiveShell>
  );
}
