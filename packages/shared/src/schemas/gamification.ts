import { z } from 'zod';

export const RANK_TIERS = [
  { minLevel: 1, title: 'Duckling Novice' },
  { minLevel: 3, title: 'Sprint Tactician' },
  { minLevel: 6, title: 'Focus Vanguard' },
  { minLevel: 10, title: 'Chrono Warden' },
  { minLevel: 15, title: 'Apex Duck' },
] as const;

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  // Smooth quadratic RPG progression: L2=100, L3=250, L4=450, L5=700...
  return 25 * (level - 1) * (level + 2);
}

export function getRankTitleForLevel(level: number): string {
  let title: string = RANK_TIERS[0].title;
  for (const tier of RANK_TIERS) {
    if (level >= tier.minLevel) {
      title = tier.title;
    }
  }
  return title;
}

export function calculateLevelProgress(totalXp: number): {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
  rankTitle: string;
} {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp && level < 99) {
    level += 1;
  }

  const currentLevelFloor = xpRequiredForLevel(level);
  const nextLevelCeiling = xpRequiredForLevel(level + 1);
  const span = Math.max(1, nextLevelCeiling - currentLevelFloor);
  const xpIntoLevel = safeXp - currentLevelFloor;
  const progressPct = Math.min(100, Math.round((xpIntoLevel / span) * 100));

  return {
    xp: safeXp,
    level,
    xpIntoLevel,
    xpForNextLevel: span,
    progressPct,
    rankTitle: getRankTitleForLevel(level),
  };
}

export interface DailyQuestItem {
  id: string;
  title: string;
  category: 'tasks' | 'habits' | 'focus';
  progress: number;
  target: number;
  xpReward: number;
  completed: boolean;
}

export const userProgressSchema = z.object({
  xp: z.number().int().min(0),
  level: z.number().int().min(1),
  xpIntoLevel: z.number().int().min(0),
  xpForNextLevel: z.number().int().min(1),
  progressPct: z.number().min(0).max(100),
  rankTitle: z.string(),
  currentStreak: z.number().int().min(0),
  longestStreak: z.number().int().min(0),
});

export type UserProgress = z.infer<typeof userProgressSchema>;
