import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { hideAsync, preventAutoHideAsync } from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastViewport } from '@/components/ui';
import { useAuthBootstrap } from '@/hooks/useAuth';
import { createAppQueryClient } from '@/services/queryClient';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

if (Platform.OS !== 'web') {
  preventAutoHideAsync().catch(() => undefined);
}

function RootShell() {
  const theme = useTheme();
  const { isBootstrapped } = useAuthBootstrap();

  useEffect(() => {
    if (isBootstrapped && Platform.OS !== 'web') {
      hideAsync().catch(() => undefined);
    }
  }, [isBootstrapped]);

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
      <ToastViewport />
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => createAppQueryClient());

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <RootShell />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
