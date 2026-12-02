# System Architecture

## High-Level Topology

Deadline Duck uses a single shared codebase for Web and Android clients backed by a unified Hono serverless API and Neon Serverless PostgreSQL:

```text
+-------------------------------------------------------+
|              Expo Universal Application               |
|         apps/mobile-web (Expo SDK 58 + Router)        |
|   - Web: React Native Web (Vercel static CDN)         |
|   - Android: Native React Native (EAS APK / AAB)      |
+---------------------------+---------------------------+
                            | HTTPS JSON (/api/*)
                            | Web: HttpOnly SameSite Cookie
                            | Android: Authorization Bearer + SecureStore
                            v
+-------------------------------------------------------+
|           Vercel Serverless Functions (Hono)          |
|            api/index.ts + api/_routes/*               |
|   - Request ID & structured logging                   |
|   - Security headers & origin-checked CORS            |
|   - Sliding-window rate limiting                      |
|   - Zod input validation (@app/shared schemas)        |
|   - Argon2id auth + HMAC-SHA256 session verification  |
|   - RBAC authorization middleware                     |
+---------------------------+---------------------------+
                            | Pooled WebSocket/TLS SQL
                            v
+-------------------------------------------------------+
|            Neon Serverless PostgreSQL                 |
|        packages/database (Drizzle ORM + Pool)         |
|   - users, sessions, user_stats, tasks, habits        |
|   - goals, focus_sessions, notes + ACID transactions  |
+-------------------------------------------------------+
```

## Monorepo Boundaries

- **`apps/mobile-web` (`@app/mobile-web`)**: Expo Router universal UI, responsive design system, TanStack Query server state, Zustand client UI/auth state, React Hook Form + Zod client validation.
- **`packages/shared` (`@app/shared`)**: Platform-independent Zod schemas, TypeScript contracts, API envelope types, pagination schemas, and shared constants. Imported by both frontend and backend.
- **`packages/database` (`@app/database`)**: Drizzle ORM schema, Neon Serverless connection pool singleton, transaction wrapper, and SQL migrations. Imported **only** by `api/`.
- **`api/`**: Single Vercel Serverless Function entry point (`api/index.ts`) routing requests through Hono. Internal modules live under `api/_*` directories (`_routes`, `_middleware`, `_services`, `_validators`, `_utils`) so Vercel does not deploy helper files as standalone endpoints or consume Hobby function limits.

## State Separation

- **Server State (TanStack Query)**: Remote identity (`/api/auth/me`), user profile (`/api/users/me`), active sessions (`/api/auth/sessions`), RPG HUD overview (`/api/dashboard/overview`), productivity insights (`/api/dashboard/insights`), tasks, habits, goals, focus sessions, notes, and health checks (`/api/health`). Mutations invalidate or update the exact affected query keys and avoid aggressive polling.
- **Client UI & Session State (Zustand)**: Theme preference (`dark` Obsidian Pro-RPG HUD default | `light` | `system`), responsive drawer open state, quick-capture modal open state, toast queue, and current bootstrapped auth snapshot.

## Cross-Platform Differences

1. **Session Token Transport & Storage**:
   - **Web** (`src/services/tokenStorage.web.ts`): Uses `HttpOnly`, `SameSite=Lax`, `Secure` (in preview/production) cookies managed by the API. `localStorage` is intentionally unused for auth tokens to prevent XSS theft, and the API omits `accessToken` from JSON responses when `X-Client-Platform: web`.
   - **Android** (`src/services/tokenStorage.android.ts`): Uses `expo-secure-store` (Android Keystore / EncryptedSharedPreferences) and attaches `Authorization: Bearer <token>` on API requests.
2. **Hardware Back Navigation**:
   - **Android** (`src/hooks/useBackHandler.android.ts`): Intercepts hardware back events via `BackHandler.addEventListener(...).remove()` so open drawers/modals dismiss before route navigation.
   - **Web** (`src/hooks/useBackHandler.ts`): Defers to browser history and `Escape` keyboard handlers.
3. **API Base URL Resolution** (`src/utils/env.ts`):
   - **Web (production/preview)**: Defaults to same-origin `''` so Vercel routes `/api/*` directly without cross-origin cookies.
   - **Web (local dev)**: Defaults to `http://localhost:3000`.
   - **Android (local emulator)**: Defaults to `http://10.0.2.2:3000`.
   - **Android (EAS preview/production)**: Uses `EXPO_PUBLIC_API_BASE_URL`.

## Cost & Performance Design

- **Zero always-on servers**: API routes scale to zero on Vercel Serverless Functions.
- **No Redis required**: Session revocation uses indexed lookups against `sessions` in Neon PostgreSQL; HMAC-SHA256 signature verification rejects forged tokens in constant time before touching the database.
- **Per-isolate rate limiting**: `api/_middleware/rateLimit.ts` uses a bounded in-memory sliding window per warm isolate. If strict cross-region global quotas are needed later, swap the store implementation for a distributed rate-limit store.
- **No AWS / Kubernetes / microservices**: Single monorepo deployment footprint keeps operational overhead and idle billing minimal.

## Service Tiers & Potential Charges

Although this architecture avoids continuously running servers, production deployments are **not guaranteed zero cost**:
- **Neon PostgreSQL**: Free tier enforces compute hours, active branch/project caps, and storage limits; exceeding them or enabling autoscaling incurs compute/storage billing.
- **Vercel**: Hobby tier is restricted to non-commercial personal use and caps serverless invocations, bandwidth, build minutes, and 12 serverless functions per deployment (mitigated here by consolidating into `api/index.ts`). Commercial projects require Vercel Pro.
- **Expo EAS Build**: Free tier caps monthly Android builds and queue priority; heavy CI usage or priority workers require an EAS paid plan.
