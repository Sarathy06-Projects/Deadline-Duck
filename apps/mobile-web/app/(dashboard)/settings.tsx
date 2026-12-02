import React from 'react';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { ProfileSettings } from '@/features/profile/ProfileSettings';

export default function SettingsScreen() {
  return (
    <ResponsiveShell title="Settings">
      <ProfileSettings />
    </ResponsiveShell>
  );
}
