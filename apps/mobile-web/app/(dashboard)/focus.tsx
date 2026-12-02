import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { FocusTimerView } from '@/features/focus/FocusTimerView';

export default function FocusScreen() {
  return (
    <ResponsiveShell title="Focus">
      <FocusTimerView />
    </ResponsiveShell>
  );
}
