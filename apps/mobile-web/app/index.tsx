import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingIndicator } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';

export default function IndexGate() {
  const user = useAuthStore((s) => s.user);
  const isBootstrapped = useAuthStore((s) => s.isBootstrapped);

  if (!isBootstrapped) {
    return <LoadingIndicator fullScreen label="Restoring session..." />;
  }

  if (user) {
    return <Redirect href="/(dashboard)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
