import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { PlannerView } from '@/features/planner/PlannerView';

export default function PlannerScreen() {
  return (
    <ResponsiveShell title="Planner">
      <PlannerView />
    </ResponsiveShell>
  );
}
