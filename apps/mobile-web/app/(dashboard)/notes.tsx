import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { NotesView } from '@/features/notes/NotesView';

export default function NotesScreen() {
  return (
    <ResponsiveShell title="Notes">
      <NotesView />
    </ResponsiveShell>
  );
}
