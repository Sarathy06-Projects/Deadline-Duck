import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { HabitsView } from '@/features/habits/HabitsView';

export default function HabitsScreen() {
  return (
    <ResponsiveShell title="Habits">
      <HabitsView />
    </ResponsiveShell>
  );
}
