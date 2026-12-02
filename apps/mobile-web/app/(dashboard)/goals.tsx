import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { GoalsView } from '@/features/goals/GoalsView';

export default function GoalsScreen() {
  return (
    <ResponsiveShell title="Goals">
      <GoalsView />
    </ResponsiveShell>
  );
}
