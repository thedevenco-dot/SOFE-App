# SOFE Staging Deployment, Operations & Rollback Runbook

This document defines the staging infrastructure, environment variable matrix, database migration protocol, smoke-test checklist, and rollback procedures for `@sofe/web` and `@sofe/api`.

> **Environment Rule:** Never reuse production secrets or production database URIs in staging. Never run `db:migrate` until the target cluster hostname and `MONGODB_DB_NAME=sofe_staging` are positively verified.

---

## 1. Staging Architecture

| Component | Service | Root / Scope | Build Command | Start / Runtime | Health / Entry |
|---|---|---|---|---|---|
| **Frontend Web (`@sofe/web`)** | Vercel (Next.js 15 + React 19) | Root Directory: `apps/web` (with monorepo root workspace resolution) | `pnpm --filter @sofe/shared build && pnpm --filter @sofe/web build` | Vercel Managed Next.js Runtime | `/` (public), `/courses`, `/privacy`, `/terms`, `/contact`, `/quizzes`, `/login`, `/dashboard` |
| **Backend API (`@sofe/api`)** | Render Web Service (`node`) | Repo root context | `pnpm install --frozen-lockfile && pnpm --filter @sofe/shared build && pnpm --filter @sofe/api build` | `node apps/api/dist/main.js` (binds `PORT`, prefix `/api/v1`) | Liveness: `/api/v1/health`<br>Readiness: `/api/v1/health/ready` |
| **Database** | Dedicated Staging MongoDB Atlas | Isolated staging DB (`sofe_staging`) + dedicated DB user | Pre-deploy: `pnpm --filter @sofe/api db:migrate` | MongoDB 8 / Atlas | Verified via `/api/v1/health/ready` |
| **Auth** | Firebase Authentication | Isolated staging Firebase project/app | Client SDK (`NEXT_PUBLIC_FIREBASE_*`) + Admin SDK (`FIREBASE_*`) | HTTPS verified domains only | Staging domain added to Firebase Authorized Domains |
| **Video Media** | Mux Video (Signed Playback) | Staging Mux signing key + webhook secret | RSA-SHA256 signed JWTs + raw-body HMAC webhook check | Webhook target: `<STAGING_API_URL>/api/v1/webhooks/mux` | Optional `MUX_PLAYBACK_ENABLED=false` if media staging disabled |

### Known Configuration Notes in Repository
- Existing `render.yaml` (`sofe-api-staging`) targets branch `develop`, sets `NODE_ENV=production` and `APP_ENV=staging`, binds `PORT=4000`, uses `/api/v1/health`, includes only `https://admin-staging.sofe.edu` in `CORS_ORIGINS`, and omits `API_BASE_URL`, `FIREBASE_*`, `MUX_*`, and `TRUST_PROXY_HOPS`. Those variables must be populated (or `render.yaml` updated once staging domain/branch is confirmed) before Render boot succeeds under strict `validateEnv`.
- `.github/workflows/deploy-staging.yml` sets `NODE_ENV=staging` on `migrate-db` (should be `NODE_ENV=production` + `APP_ENV=staging`) and currently deploys `apps/admin` rather than `apps/web`.
- Swagger (`/api/docs`) is automatically disabled whenever `NODE_ENV=production` or `APP_ENV=prod`.

---

## 2. Staging Environment Variable Matrix

### A. Backend API (`apps/api` — Render)

| Variable | Req/Opt | Visibility | Differs Prod vs Staging | Validation / Notes |
|---|---|---|---|---|
| `NODE_ENV` | Required | Public | `production` in both | Must be `production` for hardened runtime & Swagger disable |
| `APP_ENV` | Required | Public | `staging` vs `prod` | Must be `staging` (`dev` rejected under `NODE_ENV=production`) |
| `PORT` | Required | Public | Both `4000` (or Render `$PORT`) | Coerced positive int (`PORT > 0`) |
| `TRUST_PROXY_HOPS` | Recommended | Public | Match staging proxy topology | Bounded int `0..5` (defaults to `0`; blind `true` rejected). Confirm exact Render/CDN hop count before changing from `0`. |
| `API_BASE_URL` | Required | Public | Staging API URL vs Prod API URL | Must be valid `https://` non-localhost URL |
| `CORS_ORIGINS` | Required | Public | Staging Web + Admin URLs | Comma-separated `https://` origins; no wildcard `*`, no trailing slash, no path |
| `TZ` | Optional | Public | `UTC` | Default `UTC` |
| `MONGODB_URI` | Required | **Secret** | Isolated staging Atlas URI | Must start with `mongodb://` or `mongodb+srv://`; `/sofe_dev` rejected |
| `MONGODB_DB_NAME` | Required | Public | `sofe_staging` vs `sofe_prod` | Non-empty; `sofe_dev` rejected |
| `FIELD_ENCRYPTION_KEY` | Required | **Secret** | Unique staging 32-byte base64 key | `>= 32` chars; known dev defaults/placeholders rejected |
| `ADMIN_JWT_SECRET` | Required | **Secret** | Unique staging JWT secret | `>= 32` chars; `dev-`/`mock-`/`test-` prefixes rejected |
| `FIREBASE_PROJECT_ID` | Required | Public | Staging Firebase project ID | Non-empty, non-mock |
| `FIREBASE_CLIENT_EMAIL` | Required | Public | Staging service account email | Valid email format |
| `FIREBASE_PRIVATE_KEY` | Required | **Secret** | Staging service account PEM | Valid PKCS8/RSA PEM (newlines escaped `\n` or multiline); no `'...'` |
| `MUX_PLAYBACK_ENABLED` | Optional | Public | `'true'` or `'false'` | Default `'true'`; set `'false'` only if video playback is intentionally disabled |
| `MUX_WEBHOOK_ENABLED` | Optional | Public | `'true'` or `'false'` | Default `'true'`; webhooks fail closed (`401`) if `'false'` |
| `MUX_TOKEN_ID` | Cond. Req | **Secret** | Staging Mux token | Required when `MUX_PLAYBACK_ENABLED !== 'false'` |
| `MUX_TOKEN_SECRET` | Cond. Req | **Secret** | Staging Mux token secret | Required when `MUX_PLAYBACK_ENABLED !== 'false'` |
| `MUX_SIGNING_KEY_ID` | Cond. Req | Public | Staging Mux signing key ID | Required when `MUX_PLAYBACK_ENABLED !== 'false'` |
| `MUX_SIGNING_PRIVATE_KEY` | Cond. Req | **Secret** | Staging Mux RSA/PKCS8 PEM | Required when `MUX_PLAYBACK_ENABLED !== 'false'`; validated with `crypto.createPrivateKey` |
| `MUX_WEBHOOK_SECRET` | Cond. Req | **Secret** | Staging Mux webhook secret | Required `>= 16` chars whenever `MUX_WEBHOOK_ENABLED !== 'false'` (even if playback disabled) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional | Mixed | Staging Cloudinary if used | Omissible if disabled; `mock-`/`sofe-dev` rejected if set |
| `SENTRY_DSN` | Optional | **Secret** | Staging Sentry DSN | Valid URL if configured; initialized after `ConfigService` loads |

### B. Frontend Web (`apps/web` — Vercel)

| Variable | Req/Opt | Visibility | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Required | Public | Staging API URL including `/api/v1` (e.g. `https://<staging-api>/api/v1`) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Required | Public | Verified in `apps/web/src/lib/firebase.ts` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Required | Public | Must match staging Firebase project |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Required | Public | Staging Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Required | Public | Required by `getFirebaseConfig()` in `apps/web/src/lib/firebase.ts` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Required | Public | Required by `getFirebaseConfig()` in `apps/web/src/lib/firebase.ts` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Required | Public | Staging Firebase web app ID |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional | Public | Staging frontend Sentry DSN if enabled |
| `NEXT_PUBLIC_INTERNSHIP_FORM_URL` | Optional | Public | Overrides default internship Google Form URL |
| `NEXT_PUBLIC_FOUNDER_CIRCLE_URL` | Optional | Public | Overrides default Founder Circle WhatsApp URL |

---

## 3. Pre-Migration Database Identity Verification & Migration Procedure

Before executing database migrations against staging:

1. **Positively verify the database target (never print full URI with password):**
   - Inspect cluster host and confirm it is the staging cluster (`MONGODB_DB_NAME=sofe_staging`), **not** `sofe_prod` or production cluster host.
2. **Inspect pre-migration collections, counts, and indexes in `mongosh`:**
   ```js
   db.getName() // must output "sofe_staging"
   db.getCollectionNames().forEach((name) => {
     printjson({ collection: name, count: db.getCollection(name).countDocuments(), indexes: db.getCollection(name).getIndexes() });
   });
   ```
3. **Check for duplicates on unique keys** (e.g. `pointsLedger.idempotencyKey`, `enrollments(userId, courseId)`, `lessonProgress(userId, lessonId)`, `webhookEvents(provider, eventId)`) before enforcing unique indexes.
4. **Run the additive idempotent index migration:**
   ```powershell
   $env:NODE_ENV = "production"
   $env:APP_ENV = "staging"
   $env:MONGODB_DB_NAME = "sofe_staging"
   $env:MONGODB_URI = "<staging-mongodb-uri>"
   pnpm --filter @sofe/api db:migrate
   ```
5. **Confirm post-migration indexes in `mongosh`:** verify unique indexes on `webhookEvents` (`{ provider: 1, eventId: 1 }`), `enrollments` (`{ userId: 1, courseId: 1 }`), `lessonProgress` (`{ userId: 1, lessonId: 1 }`), `pointsLedger` (`{ idempotencyKey: 1 }`), `bookmarks`, `topicFollows`, and TTL indexes on `webhookEvents` (`180d`) and `notifications` (`90d`).

---

## 4. Safe Staging Environment Variable Change Procedure

1. Update staging secrets only in Render Dashboard (`sofe-api-staging` -> Environment) or Vercel Project Settings (`apps/web` -> Environment Variables scoped strictly to Preview/Staging, never Production).
2. Confirm no secrets are echoed in shell history, CI logs, or committed `.env*` files.
3. For `CORS_ORIGINS`, ensure exact `https://` origin(s) with zero trailing slashes.
4. Redeploy / restart the affected staging service (`Render -> Manual Deploy` or `Vercel -> Redeploy`), then re-verify `/api/v1/health` and `/api/v1/health/ready`.

---

## 5. Rollback Procedures

### Frontend (`apps/web` on Vercel)
1. Open Vercel Dashboard -> Staging Project (`apps/web`) -> **Deployments**.
2. Locate the last known healthy staging deployment (record deployment URL & commit SHA prior to rollout).
3. Click **Promote / Instant Rollback** (or redeploy previous healthy commit SHA).
4. Verify `/`, `/courses`, `/login`, `/privacy`, `/terms`, `/contact`, and `/quizzes` return HTTP `200` and browser console has zero CORS/API origin errors.

### Backend (`apps/api` on Render)
1. Open Render Dashboard -> `sofe-api-staging` -> **Events / Deploys**.
2. Trigger **Rollback to Previous Deploy** (targeting the prior verified commit SHA) or restore previous staging environment variable snapshot if config caused boot failure.
3. Verify `GET <STAGING_API_URL>/api/v1/health` and `GET <STAGING_API_URL>/api/v1/health/ready` return HTTP `200` (`status: "ok"`, `database: "up"`).
4. **Database safety note:** Because `create-indexes.ts` uses additive `createIndexes()` only, code rollbacks do not require dropping indexes unless an incompatible schema change was explicitly introduced.
