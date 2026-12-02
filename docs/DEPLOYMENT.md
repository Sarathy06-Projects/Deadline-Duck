# Deployment & Build Guide

## Deployment Architecture

| Component | Platform | Mechanism |
| --- | --- | --- |
| Web Frontend | **Vercel** | Static Expo Router web export (`apps/mobile-web/dist`) |
| Serverless API | **Vercel Functions** | Single Hono entry point (`api/index.ts`) |
| PostgreSQL Database | **Neon** | Pooled Neon serverless driver + Drizzle migrations |
| Android App | **Expo EAS Build** | APK (preview/internal) & AAB (Play Store production) |
| Source Control | **GitHub** | Pull request checks & automatic preview/production deploys |

---

## 1. Neon PostgreSQL Setup

1. Create a Neon project at [console.neon.tech](https://console.neon.tech).
2. Create branches for `production` (default `main`) and `preview` / `development`.
3. Copy the **pooled** connection string (`-pooler` hostname with `?sslmode=require`).
4. Run Drizzle migrations against each branch before deploying code that depends on schema changes:
   ```bash
   DATABASE_URL="postgresql://..." pnpm db:migrate
   ```

---

## 2. Vercel Deployment (Web + Serverless Functions)

This repository deploys both the Expo Web frontend and the Hono serverless API from a single Vercel project (`vercel.json` at the repo root):

- **Install Command**: `pnpm install --frozen-lockfile`
- **Build Command**: `pnpm build:web` (builds workspace packages and runs `expo export --platform web`)
- **Output Directory**: `apps/mobile-web/dist`
- **Serverless Function**: `api/index.ts` (all supporting modules under `api/_*` are prefixed with `_` so Vercel ignores them as standalone routes and stays well within Hobby's 12-function limit).
- **Rewrites**:
  - `/api/(.*)` -> `/api`
  - `/((?!api/).*)` -> `/index.html` (SPA fallback while static files in `dist/` take precedence).

### Required Vercel Environment Variables

Set these in **Vercel Project Settings -> Environment Variables** (separate values for Preview vs Production):

| Variable | Scope | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Server (Preview & Production) | Neon `-pooler` connection string |
| `SESSION_SECRET` | Server (Preview & Production) | 64+ hex characters (`crypto.randomBytes(32).toString('hex')`) |
| `APP_ENV` | Server (`preview` / `production`) | Controls secure cookies and stack trace redaction |
| `CORS_ORIGIN` | Server | Comma-separated web origins (e.g. `https://your-app.vercel.app`) |
| `EXPO_PUBLIC_API_BASE_URL` | Client Build (Optional on same-origin Web) | Leave empty for same-origin Vercel routing or set full origin |
| `EXPO_PUBLIC_APP_ENV` | Client Build | `preview` or `production` |

> Never prefix `DATABASE_URL` or `SESSION_SECRET` with `EXPO_PUBLIC_`.

---

## 3. Android Builds (Expo EAS Build)

EAS build profiles are configured in `apps/mobile-web/eas.json`:

- `development`: Development client APK for local device debugging.
- `preview`: Internal distribution **APK** (`buildType: "apk"`) for QA and direct sideload testing.
- `production`: Auto-incrementing **AAB** (`buildType: "app-bundle"`) for Google Play Console submission.

### Prerequisites

```bash
npm install -g eas-cli
eas login
cd apps/mobile-web
eas init
```

Update `EXPO_PUBLIC_API_BASE_URL` inside `apps/mobile-web/eas.json` (or EAS Environment Variables) to point to your deployed Vercel preview/production URLs.

### Build Commands

From the repository root:

```bash
# Build installable Android APK (preview profile)
pnpm build:android

# Build Google Play Store AAB (production profile)
pnpm --filter @app/mobile-web build:android:aab
```

### Local Android Native Verification (Optional on Windows/macOS/Linux)

To inspect or compile the generated native Android Gradle project locally:

```bash
cd apps/mobile-web
npx expo prebuild --platform android
```

---

## 4. Cost Considerations & Free-Tier Limits

- **Vercel Hobby**: Non-commercial personal projects only; includes monthly limits on serverless function invocations, execution duration, edge requests, and 12 functions per deployment. Commercial apps require Vercel Pro.
- **Neon Free Plan**: Includes monthly compute-hour, storage, and branch limits; heavy traffic or always-warm scaling incurs paid compute/storage usage.
- **Expo EAS Free Plan**: Limited monthly native build credits and shared build queues; high build frequency or priority queues require paid EAS plans.
