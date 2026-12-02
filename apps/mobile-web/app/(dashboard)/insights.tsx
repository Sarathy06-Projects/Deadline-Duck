import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { InsightsView } from '@/features/insights/InsightsView';

export default function InsightsScreen() {
  return (
    <ResponsiveShell title="Insights">
      <InsightsView />
    </ResponsiveShell>
  );
}
