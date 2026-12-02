import fs from 'node:fs';
import path from 'node:path';
import { getTableColumns } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { checkDatabaseHealth, sessions, users } from '../src/index.js';

describe('database schema & migrations', () => {
  it('defines all required columns on users and sessions tables', () => {
    const userCols = Object.keys(getTableColumns(users));
    expect(userCols).toEqual([
      'id',
      'name',
      'email',
      'passwordHash',
      'role',
      'isActive',
      'createdAt',
      'updatedAt',
    ]);

    const sessionCols = Object.keys(getTableColumns(sessions));
    expect(sessionCols).toEqual([
      'id',
      'userId',
      'tokenHash',
      'platform',
      'userAgent',
      'ipAddress',
      'expiresAt',
      'revokedAt',
      'createdAt',
      'updatedAt',
    ]);
  });

  it('contains valid generated Drizzle SQL migrations and journal metadata', () => {
    const migrationsDir = path.resolve(__dirname, '../src/migrations');
    const journalPath = path.join(migrationsDir, 'meta', '_journal.json');
    expect(fs.existsSync(journalPath)).toBe(true);

    const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8')) as {
      entries: Array<{ tag: string }>;
    };
    expect(journal.entries.length).toBeGreaterThanOrEqual(2);

    const sqlText = journal.entries
      .map((entry) => fs.readFileSync(path.join(migrationsDir, `${entry.tag}.sql`), 'utf8'))
      .join('\n');

    expect(sqlText).toContain('CREATE TABLE "users"');
    expect(sqlText).toContain('CREATE TABLE "sessions"');
    expect(sqlText).toContain('CREATE TABLE "tasks"');
    expect(sqlText).toContain('CREATE TABLE "habits"');
    expect(sqlText).toContain('CREATE TABLE "goals"');
    expect(sqlText).toContain('CREATE TABLE "focus_sessions"');
    expect(sqlText).toContain('CREATE TABLE "notes"');
    expect(sqlText).toContain('CREATE TABLE "user_stats"');
    expect(sqlText).toContain('REFERENCES "public"."users"("id") ON DELETE cascade');
    expect(sqlText).toContain('users_email_unique_idx');
    expect(sqlText).toContain('sessions_token_hash_unique_idx');
  });

  it('reports disconnected health gracefully when DATABASE_URL is absent', async () => {
    const previous = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const health = await checkDatabaseHealth();
      expect(health).toEqual({ connected: false });
    } finally {
      if (previous !== undefined) {
        process.env.DATABASE_URL = previous;
      }
    }
  });
});
