import React from 'react';
import * as ReactNative from 'react-native';
import { Text } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResponsiveShell } from '@/components/layout/ResponsiveShell';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useUiStore } from '@/stores/uiStore';

async function renderShellWithWidth(width: number, height = 800) {
  vi.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
    width,
    height,
    scale: 1,
    fontScale: 1,
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ResponsiveShell title="Dashboard">
          <Text>Main Body</Text>
        </ResponsiveShell>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Web and mobile responsiveness', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders persistent sidebar and omits mobile menu/bottom tabs on desktop (>=1024px)', async () => {
    await renderShellWithWidth(1280);
    expect(screen.getByText('DAYFLOW')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open navigation menu' })).toBeNull();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
  });

  it('renders drawer menu trigger and 5 primary mobile tabs on tablet (820px)', async () => {
    await renderShellWithWidth(820);
    expect(screen.queryByText('DAYFLOW')).toBeNull();
    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
  });

  it('renders mobile layout cleanly on narrow viewports (390px) in Light Mode by default', async () => {
    expect(useUiStore.getState().themePreference).toBe('light');
    await renderShellWithWidth(390, 844);
    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Quick Capture' })).toBeTruthy();
    expect(screen.getByText('Main Body')).toBeTruthy();
  });
});
