# Deadline Duck — Universal Web & Android Application Foundation

A production-ready monorepo foundation for building universal **Web** and **Android** applications from one shared codebase:

- **Frontend**: Expo (SDK 58), React Native (`0.88`), React Native Web, Expo Router, TypeScript (strict), React Native Reanimated, Gesture Handler, TanStack Query, Zustand, React Hook Form, Zod
- **Serverless API**: Hono on Vercel Functions (`api/index.ts`), Zod request validation, Argon2id (`hash-wasm`), HMAC-SHA256 + SHA-256 database-backed revocable sessions, RBAC, sliding-window rate limiting, structured logging, CORS
- **Database**: Neon Serverless PostgreSQL (`@neondatabase/serverless` `Pool`), Drizzle ORM, Drizzle Kit SQL migrations

---

## Project Structure

```text
deadline-duck/
├── apps/
│   └── mobile-web/                  # @app/mobile-web (Expo Universal App)
│       ├── app/                     # Expo Router routes ((auth), (dashboard), +not-found)
│       ├── src/
│       │   ├── components/          # Shared universal UI design system, gamified HUD & ResponsiveShell
│       │   ├── features/            # Auth, Overview, Planner, Tasks, Habits, Goals, Focus, Notes, Insights, Settings
│       │   ├── hooks/               # TanStack Query, responsive breakpoints, Android back handler
│       │   ├── services/            # Centralized API client + platform token storage
│       │   ├── stores/              # Zustand client UI & auth session state
│       │   ├── theme/               # Design tokens + Light/Dark ThemeProvider
│       │   ├── utils/               # Client env & formatting helpers
│       │   └── types/               # Frontend TypeScript types
│       ├── assets/                  # App icon, adaptive icon, splash screen, favicon
│       ├── tests/                   # Component & responsiveness Vitest + RNTL tests
│       ├── app.json
│       ├── eas.json
│       ├── metro.config.js
│       └── babel.config.js
├── packages/
│   ├── shared/                      # @app/shared (Zod schemas, API contracts, constants)
│   └── database/                    # @app/database (Drizzle schema, Neon Pool, SQL migrations)
├── api/                             # Vercel Serverless Hono API (single entrypoint: api/index.ts)
│   ├── index.ts                     # Vercel function handler
│   ├── _app.ts                      # Hono app router & global middleware
│   ├── _dev.ts                      # Local development server (@hono/node-server)
│   ├── _routes/                     # health, auth, users, dashboard, tasks, habits, goals, focus, notes
│   ├── _middleware/                 # auth/RBAC, cors, errorHandler, rateLimit, logger, securityHeaders
│   ├── _services/                   # Domain services & RPG XP/streak business logic (with ACID transactions)
│   ├── _validators/                 # Zod request validator wrapper
│   ├── _utils/                      # env, Argon2id password, HMAC tokens, cookies, response envelopes
│   └── tests/                       # Security unit tests & HTTP API integration tests
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── DEPLOYMENT.md
├── .env.example
├── vercel.json
└── package.json
```

> **Note on `api/_*` subdirectories**: Vercel treats every `.ts` file in `/api` not prefixed with `_` as an independent Serverless Function endpoint. Placing internal modules under `api/_routes`, `api/_middleware`, `api/_services`, `api/_validators`, and `api/_utils` ensures Vercel deploys **one** function (`api/index.ts`) and respects Hobby plan limits.

---

## Prerequisites (Windows Development Setup)

1. **Node.js 22+ or 24 LTS** (verified on Node `v24.14.1`)
2. **pnpm 10/11+** (`corepack enable` or `npm install -g pnpm`)
3. **Git**
4. **Neon PostgreSQL Account** (for live database & migrations)
5. **Android Studio / Android SDK** (optional locally for emulator testing; cloud APKs/AABs run via Expo EAS Build)
6. **Vercel CLI** (`npm install -g vercel`) & **EAS CLI** (`npm install -g eas-cli`) for deployment

---

## Installation & Local Development

1. **Install workspace dependencies**:
   ```powershell
   pnpm install
   ```

2. **Configure environment variables**:
   ```powershell
   Copy-Item .env.example .env
   ```
   Fill in `.env`:
   - `DATABASE_URL`: Your Neon pooled (`-pooler`) PostgreSQL connection string.
   - `SESSION_SECRET`: Generate a 64-char hex secret:
     ```powershell
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - `APP_ENV=development`
   - `CORS_ORIGIN=http://localhost:8081,http://localhost:3000`
   - `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000` (for local Web; use `http://10.0.2.2:3000` for Android Emulator)

3. **Build shared packages & apply database migrations**:
   ```powershell
   pnpm build:packages
   pnpm db:migrate
   ```

4. **Start the local serverless API and Expo Web app**:
   In terminal 1:
   ```powershell
   pnpm dev:api
   ```
   In terminal 2:
   ```powershell
   pnpm dev:web
   ```
   Or run both concurrently:
   ```powershell
   pnpm dev
   ```

5. **Run on Android Emulator**:
   Set `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000` in `.env` (or `apps/mobile-web/.env.local`) so the Android emulator reaches your Windows host port `3000`, then run:
   ```powershell
   pnpm --filter @app/mobile-web dev:android
   ```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev:api` | Runs local Hono API server on `http://localhost:3000/api` with watch reload |
| `pnpm dev:web` | Starts Expo Web dev server (`http://localhost:8081`) |
| `pnpm build:web` | Builds `@app/shared`, `@app/database`, and exports static Expo Web bundle to `apps/mobile-web/dist` |
| `pnpm build:android` | Runs EAS Build (`preview` profile) to generate an installable Android APK |
| `pnpm test` | Runs Vitest across `shared`, `database`, `api`, and `mobile-web` |
| `pnpm lint` | Runs ESLint across the entire monorepo |
| `pnpm typecheck` | Runs strict TypeScript checking across all packages, app, and API |
| `pnpm db:generate` | Generates Drizzle SQL migration files from schema changes |
| `pnpm db:migrate` | Applies pending Drizzle SQL migrations to `DATABASE_URL` |
| `pnpm db:studio` | Opens Drizzle Studio for inspecting Neon database tables |

---

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and Neon PostgreSQL health & latency check |
| `POST` | `/api/auth/register` | Public (rate-limited) | Creates user + initial session in an ACID transaction |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verifies Argon2id password and creates revocable session |
| `POST` | `/api/auth/logout` | Authenticated | Revokes current session and clears cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns verified user and active session metadata |
| `GET` | `/api/auth/sessions` | Authenticated | Paginated list of active sessions |
| `DELETE` | `/api/auth/sessions/:id` | Authenticated | Revokes a specific owned session |
| `GET` | `/api/users/me` | Authenticated | Fetches authenticated user's profile |
| `PATCH` | `/api/users/me` | Authenticated | Updates validated profile fields (`name`, `email`) |
| `GET` | `/api/users` | Admin (`role: 'admin'`) | Paginated user directory with optional search |
| `GET` | `/api/dashboard/overview` | Authenticated | Aggregated daily RPG HUD overview, quests, tasks, habits, and goals |
| `GET` | `/api/dashboard/insights` | Authenticated | 7-day productivity trends, completion rates, and procrastination signals |
| `GET/POST/PATCH/DELETE` | `/api/tasks` | Authenticated | Task CRUD, subtasks, priorities, recurrence, postpone, and XP completion |
| `GET/POST/PATCH/DELETE` | `/api/habits` | Authenticated | Habit CRUD, streak calculation, and daily check-in toggle |
| `GET/POST/PATCH/DELETE` | `/api/goals` | Authenticated | Goal & milestone management with automatic task-linked progress |
| `GET/POST` | `/api/focus` | Authenticated | Pomodoro focus sessions, distraction logging, and Focus XP awards |
| `GET/POST/PATCH/DELETE` | `/api/notes` | Authenticated | Notes & quick capture inbox with 1-tap conversion to task |

---

## Security Checklist

- [x] `DATABASE_URL` and `SESSION_SECRET` are strictly server-only; never prefixed with `EXPO_PUBLIC_`.
- [x] Client never connects directly to Neon PostgreSQL.
- [x] Passwords hashed with Argon2id (`m=19456` KiB, `t=2`, `p=1`) and timing-mitigated dummy verification on unknown emails.
- [x] Opaque 256-bit session tokens signed with HMAC-SHA256; only SHA-256 hashes stored in PostgreSQL `sessions` table.
- [x] Web uses `HttpOnly`, `SameSite=Lax`, `Secure` (preview/production) cookies; `localStorage` is never used for auth tokens.
- [x] Android stores Bearer tokens in `expo-secure-store` (Android Keystore / EncryptedSharedPreferences).
- [x] Cookie-authenticated mutations validate `Origin` / `Referer` / custom request headers to prevent CSRF.
- [x] Server derives identity & role exclusively from verified DB sessions (`users.is_active = true` enforced on every request).
- [x] Uniform Zod validation, centralized error handling (redacting stack traces in production), security headers, and rate limiting.

---

## Testing Instructions

Run the complete verification suite:

```powershell
pnpm typecheck
pnpm lint
pnpm test
```

What is tested (36 Vitest specs across 9 files):
- **Zod Schemas & Gamification (`packages/shared/tests/schemas.test.ts`, `gamification.test.ts`)**: Registration/login validation, email normalization, password complexity, partial profile update refinement, pagination coercion/clamping, level curve XP math, and rank tier progression.
- **Database & Migrations (`packages/database/tests/migrations.test.ts`)**: Drizzle column definitions, generated SQL migration DDL, foreign keys, indexes, and graceful disconnected health reporting across all 11 tables.
- **Security Primitives (`api/tests/security.test.ts`)**: Argon2id hashing/verification, HMAC-SHA256 token signing & tampering rejection, production env validation.
- **API Integration & Auth/RBAC (`api/tests/api.integration.test.ts`, `productivity.integration.test.ts`)**: Full HTTP request/response tests for registration, Web `HttpOnly` cookies vs Android Bearer tokens, CSRF origin blocking, RBAC enforcement (`403` vs `200`), profile updates, session revocation, Zod `400` error envelopes, `429` rate limiting, and authenticated task/habit/goal/focus/note route protection & validation (using mocked DB client).
- **UI Components & Gamified HUD (`apps/mobile-web/tests/components.test.tsx`, `gamified.test.tsx`)**: Interactive RNTL tests for `Button`, `Input`, `Textarea`, `Checkbox`, `RadioGroup`, `Tabs`, `Dropdown`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `LoginForm`, `XpProgressBar`, `StatHudCard`, `StreakBadge`, `QuestRow`, and `PriorityChip`.
- **Responsiveness (`apps/mobile-web/tests/responsive.test.tsx`)**: Viewport breakpoint tests (`1280px` desktop sidebar vs `820px` tablet & `390px` mobile drawer + bottom tabs).

---

## Further Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Database & Migrations Guide](docs/DATABASE.md)
- [Vercel & EAS Android Deployment Guide](docs/DEPLOYMENT.md)
