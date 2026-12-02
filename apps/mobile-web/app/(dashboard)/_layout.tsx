import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { LoadingIndicator } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';

export default function DashboardLayout() {
  const user = useAuthStore((s) => s.user);
  const isBootstrapped = useAuthStore((s) => s.isBootstrapped);

  if (!isBootstrapped) {
    return <LoadingIndicator fullScreen label="Verifying session..." />;
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
