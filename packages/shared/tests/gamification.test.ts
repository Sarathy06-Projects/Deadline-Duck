import { describe, expect, it } from 'vitest';
import {
  calculateLevelProgress,
  createGoalSchema,
  createHabitSchema,
  createNoteSchema,
  createTaskSchema,
  startFocusSessionSchema,
  xpRequiredForLevel,
} from '../src/index';

describe('gamification & PRD schemas', () => {
  it('computes RPG level curve and rank titles deterministically', () => {
    expect(xpRequiredForLevel(1)).toBe(0);
    expect(xpRequiredForLevel(2)).toBe(100);
    expect(xpRequiredForLevel(3)).toBe(250);

    const lv1 = calculateLevelProgress(0);
    expect(lv1.level).toBe(1);
    expect(lv1.rankTitle).toBe('Duckling Novice');
    expect(lv1.progressPct).toBe(0);

    const lv3 = calculateLevelProgress(300);
    expect(lv3.level).toBe(3);
    expect(lv3.rankTitle).toBe('Sprint Tactician');
    expect(lv3.xpIntoLevel).toBe(50);
  });

  it('validates task, habit, goal, focus, and note schemas', () => {
    const task = createTaskSchema.parse({
      title: 'Finish quarterly roadmap',
      priority: 'high',
      subtasks: [{ title: 'Draft outline' }],
    });
    expect(task.estimatedMinutes).toBe(25);
    expect(task.subtasks).toHaveLength(1);

    const habit = createHabitSchema.parse({
      title: 'Morning sprint',
      frequency: 'daily',
      reminderTime: '08:30',
    });
    expect(habit.reminderTime).toBe('08:30');
    expect(
      createHabitSchema.safeParse({ title: 'Bad time', reminderTime: '25:99' }).success,
    ).toBe(false);

    const goal = createGoalSchema.parse({
      title: 'Ship Deadline Duck',
      milestones: ['Schema', 'HUD'],
    });
    expect(goal.milestones).toHaveLength(2);

    const focus = startFocusSessionSchema.parse({ mode: 'focus', plannedMinutes: 25 });
    expect(focus.plannedMinutes).toBe(25);

    const note = createNoteSchema.parse({ title: 'Architecture note', content: 'Details' });
    expect(note.folder).toBe('Inbox');
  });
});
