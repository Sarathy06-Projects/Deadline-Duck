import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { TasksView } from '@/features/tasks/TasksView';

export default function TasksScreen() {
  return (
    <ResponsiveShell title="Tasks">
      <TasksView />
    </ResponsiveShell>
  );
}
