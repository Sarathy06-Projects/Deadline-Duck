import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function AuthLayout() {
  const user = useAuthStore((s) => s.user);
  const isBootstrapped = useAuthStore((s) => s.isBootstrapped);

  if (isBootstrapped && user) {
    return <Redirect href="/(dashboard)" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
