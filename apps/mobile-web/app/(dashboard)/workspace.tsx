import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { WorkspaceShowcase } from '@/features/dashboard/WorkspaceShowcase';

export default function WorkspaceScreen() {
  return (
    <ResponsiveShell
      title="UI Workspace"
      subtitle="Cross-platform design system components for Web and Android"
    >
      <WorkspaceShowcase />
    </ResponsiveShell>
  );
}
