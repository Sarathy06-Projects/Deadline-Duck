# Database Architecture

## Overview

Deadline Duck uses **Neon Serverless PostgreSQL** with **Drizzle ORM** and **Drizzle Kit** migrations inside the `@app/database` workspace package (`packages/database/`).

All database connections, schema definitions, and SQL queries execute strictly inside server-side API modules (`api/`). Client builds (`apps/mobile-web/`) never import `@app/database`, never open direct database connections, and never receive `DATABASE_URL` in any `EXPO_PUBLIC_*` variable.

## Driver & Connection Pooling

- **Driver**: `@neondatabase/serverless` (`Pool`) paired with `drizzle-orm/neon-serverless`.
- **Why `neon-serverless` Pool instead of `neon-http`**:
  - `neon-http` is stateless per query and does not support interactive multi-statement ACID transactions (`db.transaction(async (tx) => ...)`).
  - `neon-serverless` `Pool` supports interactive PostgreSQL transactions (`withTransaction` in `packages/database/src/client.ts`) and reuses WebSocket/TLS connections across warm serverless invocations.
- **Pooling configuration**:
  - `DATABASE_URL` should use the Neon `-pooler` hostname (PgBouncer transaction pooling) in preview and production.
  - `packages/database/src/client.ts` caches a singleton `Pool` and `Database` instance on `globalThis.__deadlineDuckDb` (`max: 10`, `idleTimeoutMillis: 30_000`, `connectionTimeoutMillis: 10_000`), preventing unnecessary connections on every serverless invocation.

## Schema Design

### `users` (`packages/database/src/schema/users.ts`)

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key, `defaultRandom()` |
| `name` | `varchar(80)` | Not null |
| `email` | `varchar(255)` | Not null, unique index (`users_email_unique_idx`) |
| `password_hash` | `text` | Not null, PHC-encoded Argon2id hash |
| `role` | `user_role` enum | `'user' \| 'admin'`, default `'user'`, not null |
| `is_active` | `boolean` | Default `true`, not null |
| `created_at` | `timestamptz` | Default `now()`, not null |
| `updated_at` | `timestamptz` | Default `now()`, auto-updated, not null |

Indexes:
- `users_email_unique_idx` (`email`)
- `users_role_active_idx` (`role`, `is_active`)
- `users_created_at_idx` (`created_at`)

### `sessions` (`packages/database/src/schema/sessions.ts`)

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key, `defaultRandom()` |
| `user_id` | `uuid` | Foreign key to `users.id` (`ON DELETE CASCADE`), not null |
| `token_hash` | `varchar(64)` | SHA-256 hex digest of raw opaque token, unique index (`sessions_token_hash_unique_idx`) |
| `platform` | `varchar(20)` | `'web' \| 'android' \| 'ios' \| 'unknown'`, default `'web'` |
| `user_agent` | `varchar(512)` | Nullable client metadata |
| `ip_address` | `varchar(64)` | Nullable client IP |
| `expires_at` | `timestamptz` | Not null |
| `revoked_at` | `timestamptz` | Nullable; non-null marks immediate revocation |
| `created_at` | `timestamptz` | Default `now()`, not null |
| `updated_at` | `timestamptz` | Default `now()`, auto-updated, not null |

Indexes:
- `sessions_token_hash_unique_idx` (`token_hash`)
- `sessions_user_id_idx` (`user_id`)
- `sessions_expires_at_idx` (`expires_at`)

### Productivity & Gamification Tables (`0001_closed_young_avengers.sql`)

- **`user_stats`** (`packages/database/src/schema/gamification.ts`): `user_id` (PK/FK -> `users.id`), `xp`, `current_streak`, `longest_streak`, `last_active_date`, `updated_at`.
- **`goals` & `goal_milestones`** (`packages/database/src/schema/goals.ts`): Goals (`status`: `'active' | 'completed' | 'archived'`), target dates, categories, and ordered milestone checklists.
- **`tasks` & `task_subtasks`** (`packages/database/src/schema/tasks.ts`): Tasks (`status`: `'pending' | 'completed'`, `priority`: `'low' | 'medium' | 'high' | 'urgent'`, `energy_level`, `recurrence`, `due_date`, `scheduled_start`, `scheduled_end`, `estimated_minutes`, `is_my_day`, `postpone_count`, `xp_awarded`, optional `goal_id`) and subtasks.
- **`habits` & `habit_logs`** (`packages/database/src/schema/habits.ts`): Daily/weekly habits (`current_streak`, `longest_streak`, `reminder_time`) and unique `(habit_id, completed_date)` check-in logs.
- **`focus_sessions`** (`packages/database/src/schema/focus.ts`): Pomodoro focus/break sessions linked optionally to tasks (`planned_minutes`, `actual_minutes`, `distractions_count`, `xp_earned`, `status`).
- **`notes`** (`packages/database/src/schema/notes.ts`): Quick capture & foldered notes with optional `linked_task_id`.

## Transactions

User registration (`api/_services/auth.service.ts`) executes inside `withTransaction(async (tx) => ...)`, ensuring user creation and initial session issuance commit or roll back atomically.

## Migrations Workflow

Always evolve production and preview databases via Drizzle Kit SQL migrations rather than manual table edits:

1. Edit Drizzle schemas under `packages/database/src/schema/`.
2. Generate SQL migration files:
   ```bash
   pnpm db:generate
   ```
3. Inspect the generated `.sql` file in `packages/database/src/migrations/`.
4. Apply migrations to the target Neon branch:
   ```bash
   pnpm db:migrate
   ```
5. Inspect tables locally if needed:
   ```bash
   pnpm db:studio
   ```

Using Neon branching, run `pnpm db:migrate` against a preview branch before promoting migrations to production.
