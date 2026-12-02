import { beforeEach, describe, expect, it } from 'vitest';
import app from '../_app.js';
import { buildDailyQuests } from '../_services/gamification.service.js';
import { resetServerEnvCache } from '../_utils/env.js';

describe('PRD productivity endpoints & gamification logic', () => {
  beforeEach(() => {
    process.env.APP_ENV = 'test';
    process.env.SESSION_SECRET = 'integration-test-session-secret-at-least-32-chars';
    resetServerEnvCache();
  });

  it('builds daily quests accurately from daily execution counts', () => {
    const partial = buildDailyQuests({
      tasksCompletedToday: 2,
      habitsCompletedToday: 2,
      focusSessionsToday: 0,
    });

    expect(partial[0]?.completed).toBe(false);
    expect(partial[0]?.progress).toBe(2);
    expect(partial[1]?.completed).toBe(true);
    expect(partial[2]?.completed).toBe(false);
  });

  it('protects all productivity routes against unauthenticated requests', async () => {
    const endpoints: Array<{ method: string; path: string }> = [
      { method: 'GET', path: '/api/dashboard/overview' },
      { method: 'GET', path: '/api/dashboard/insights' },
      { method: 'GET', path: '/api/tasks' },
      { method: 'POST', path: '/api/tasks' },
      { method: 'GET', path: '/api/habits' },
      { method: 'GET', path: '/api/goals' },
      { method: 'GET', path: '/api/focus' },
      { method: 'GET', path: '/api/notes' },
    ];

    for (const ep of endpoints) {
      const res = await app.request(ep.path, { method: ep.method });
      expect(res.status).toBe(401);
    }
  });
});
