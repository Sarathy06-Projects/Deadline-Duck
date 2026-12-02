import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it } from 'vitest';
import {
  PriorityChip,
  QuestRow,
  StatHudCard,
  StreakBadge,
  XpProgressBar,
} from '@/components/gamified';
import { FocusTimerView } from '@/features/focus/FocusTimerView';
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

describe('Apple HIG Gamified UI', () => {
  it('renders XpProgressBar with level, rank title, and streak', async () => {
    await renderWithProviders(
      <XpProgressBar
        progress={{
          xp: 310,
          level: 3,
          xpIntoLevel: 60,
          xpForNextLevel: 200,
          progressPct: 30,
          rankTitle: 'Sprint Tactician',
          currentStreak: 5,
          longestStreak: 12,
        }}
      />,
    );

    expect(screen.getByText('LV 03')).toBeTruthy();
    expect(screen.getByText('Sprint Tactician')).toBeTruthy();
    expect(screen.getByText('310 Total XP')).toBeTruthy();
    expect(screen.getByText('5d Streak')).toBeTruthy();
    expect(screen.getByText('30%')).toBeTruthy();
  });

  it('renders StatHudCard, QuestRow, StreakBadge, and PriorityChip', async () => {
    await renderWithProviders(
      <>
        <StatHudCard label="Productivity Score" value="88%" subtitle="Today" icon="pulse" />
        <QuestRow
          quest={{
            id: 'q1',
            title: 'Clear 3 priority tasks',
            category: 'tasks',
            progress: 2,
            target: 3,
            xpReward: 45,
            completed: false,
          }}
        />
        <StreakBadge streak={7} />
        <PriorityChip priority="urgent" />
      </>,
    );

    expect(screen.getByText('88%')).toBeTruthy();
    expect(screen.getByText('Clear 3 priority tasks')).toBeTruthy();
    expect(screen.getByText('+45 XP')).toBeTruthy();
    expect(screen.getByText('2/3')).toBeTruthy();
    expect(screen.getByText('7d Streak')).toBeTruthy();
    expect(screen.getByText('URGENT')).toBeTruthy();
  });

  it('renders FocusTimerView Pomodoro clock and controls', async () => {
    await renderWithProviders(<FocusTimerView />);

    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start Sprint' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Focus 25m' })).toBeTruthy();
  });
});
