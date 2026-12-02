import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  ErrorState,
  Input,
  RadioGroup,
  Tabs,
  Textarea,
} from '@/components/ui';
import { LoginForm } from '@/features/auth/LoginForm';
import { ThemeProvider } from '@/theme/ThemeProvider';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Universal UI Component System', () => {
  it('renders Button and fires onPress unless disabled or loading', async () => {
    const onPress = vi.fn();
    await renderWithProviders(<Button label="Submit" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    const disabledPress = vi.fn();
    await renderWithProviders(<Button label="Blocked" loading onPress={disabledPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Blocked' }));
    expect(disabledPress).not.toHaveBeenCalled();
  });

  it('supports Input password visibility toggle and error alerts', async () => {
    await renderWithProviders(
      <Input
        label="Secret Key"
        value="Pass1234"
        enablePasswordToggle
        error="Invalid value"
      />,
    );

    expect(screen.getByText('Invalid value')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Show password' });
    await fireEvent.press(toggle);
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeTruthy();
  });

  it('displays character counter in Textarea', async () => {
    await renderWithProviders(
      <Textarea label="Notes" value="Hello" maxLength={100} showCount />,
    );
    expect(screen.getByText('5/100')).toBeTruthy();
  });

  it('updates Checkbox, RadioGroup, Tabs, and Dropdown interactively', async () => {
    function InteractiveHarness() {
      const [checked, setChecked] = useState(false);
      const [radio, setRadio] = useState<'a' | 'b'>('a');
      const [tab, setTab] = useState<'first' | 'second'>('first');
      const [region, setRegion] = useState<string | null>(null);

      return (
        <>
          <Checkbox checked={checked} onChange={setChecked} label="Accept Terms" />
          <RadioGroup
            label="Mode"
            value={radio}
            onChange={setRadio}
            options={[
              { value: 'a', label: 'Option A' },
              { value: 'b', label: 'Option B' },
            ]}
          />
          <Tabs
            activeKey={tab}
            onChange={setTab}
            items={[
              { key: 'first', label: 'First Tab' },
              { key: 'second', label: 'Second Tab' },
            ]}
          />
          <Dropdown
            label="Region"
            placeholder="Pick region"
            value={region}
            onChange={setRegion}
            options={[{ label: 'US East', value: 'us-east' }]}
          />
        </>
      );
    }

    await renderWithProviders(<InteractiveHarness />);

    const checkbox = screen.getByRole('checkbox', { name: 'Accept Terms' });
    await fireEvent.press(checkbox);
    expect(checkbox.props.accessibilityState.checked).toBe(true);

    const radioB = screen.getByRole('radio', { name: 'Option B' });
    await fireEvent.press(radioB);
    expect(radioB.props.accessibilityState.selected).toBe(true);

    const secondTab = screen.getByRole('tab', { name: 'Second Tab' });
    await fireEvent.press(secondTab);
    expect(secondTab.props.accessibilityState.selected).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'Region' }));
    await fireEvent.press(screen.getByText('US East'));
    expect(screen.getByText('US East')).toBeTruthy();
  });

  it('renders EmptyState, ErrorState retry, and ConfirmDialog actions', async () => {
    const onRetry = vi.fn();
    const onConfirm = vi.fn();
    await renderWithProviders(
      <>
        <EmptyState title="Nothing here" description="Empty queue" />
        <ErrorState message="Network timeout" onRetry={onRetry} />
        <ConfirmDialog
          visible
          title="Delete item?"
          message="This cannot be undone"
          onConfirm={onConfirm}
          onCancel={() => undefined}
        />
      </>,
    );

    expect(screen.getByText('Nothing here')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('validates LoginForm using shared Zod schema before submitting', async () => {
    await renderWithProviders(<LoginForm />);

    await fireEvent.changeText(screen.getByLabelText('Email address'), 'not-valid');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email address')).toBeTruthy();
    });
  });
});
