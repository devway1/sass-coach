# SASS-Coach — Test Report

Date: 2026-11-27 · Environment: Linux sandbox, Node v24.22.1, npm 10.9.4, **no PostgreSQL / no Docker available** (as anticipated in the brief).

## 1. Backend build (TypeScript)

```
cd server && npm run build   →   tsc -p tsconfig.json — exit 0, zero errors
```
Verified twice: against the PostgreSQL Prisma client and against the SQLite-mirror client.

## 2. Prisma schema

```
npx prisma validate   →   "The schema at prisma/schema.prisma is valid 🚀"
```
Provider shipped: **postgresql** (`prisma/schema.prisma`). Migrations for production: `npm run prisma:migrate` / `prisma migrate deploy` (documented in README; not runnable here without a Postgres server).

## 3. Unit tests (vitest) — 10/10 passed

```
cd server && npm test
✓ tests/utils.test.ts (10 tests)
Test Files  1 passed (1) · Tests  10 passed (10)
```
Coverage: bcrypt password hash/verify, sha256 determinism, coupon discount calc (percentage, fixed-capped, min-amount, none), calorie calc (Mifflin-St Jeor BMR/TDEE, fat-loss floor 1200 kcal, macro split).

## 4. End-to-end smoke test (curl) — 14/14 passed

Reproducible: `cd server && npm run smoke` (`scripts/smoke-test.sh`). It generates `prisma/schema.sqlite.prisma` from the shipped schema (enums→strings, Json kept — Prisma 6 supports Json on SQLite), pushes the DB, seeds, builds, boots the real server on port 4100, and asserts:

| # | Check | Result |
|---|---|---|
| 1 | `GET /api/health` | PASS — `{"status":"ok","service":"sass-coach-api"}` |
| 2 | `POST /auth/register` (6-step fields) | PASS — User + TraineeProfile created, tokens returned |
| 3 | `POST /auth/login` admin | PASS |
| 4 | `POST /auth/login` trainee | PASS |
| 5 | `POST /auth/refresh` rotation | PASS — new access token issued |
| 6 | Old refresh token reused | PASS — **401** (rotation enforced) |
| 7 | Trainee → `GET /admin/stats` | PASS — **403** (RBAC) |
| 8 | Anonymous → `GET /admin/stats` | PASS — **401** |
| 9 | `GET /packages` (public) | PASS — contains الاحترافية (499) |
| 10 | `POST /check-ins` as trainee | PASS — created with weight 92.8, measurements stored |
| 11 | `GET /admin/stats` as admin | PASS — totalUsers 5, trainees 3, coaches 1, packages 3, active subs 1, pending 1 |
| 12 | Revenue integrity | PASS — revenue total **499** = the single CONFIRMED payment only (the PENDING 299 payment is excluded) |
| 13 | `POST /coupons/validate` WELCOME10 on 499 | PASS — valid, 10% |
| 14 | `POST /subscriptions` | PASS — subscription + payment created as **PENDING** (never auto-paid) |

Final line of the run: `SMOKE RESULT: 14 passed, 0 failed`.

## 5. Frontend verification

```
npm install            → 532 packages installed
npx tsc --noEmit       → zero errors
npm run build          → Next.js 13.5 production build succeeded; all 40 routes compiled
                         (○ static), including every wired page:
                         /auth/login, /register, /blog, /contact,
                         /admin/dashboard (+clients/coaches/packages/blog),
                         /dashboard/progress, / (pricing section)
```
The Cairo Google Font fetched successfully in this sandbox, so no font fallback workaround was needed.

## 6. Shipped-state boot check

After the smoke test, the **PostgreSQL** client was regenerated (`Generated Prisma Client v6.19.3`), the server rebuilt, and the compiled server booted: `/api/health` → 200 OK, `/api/docs` (Swagger) → 200. DB-backed endpoints correctly return a sanitized `500 { code: "INTERNAL_ERROR" }` here because no PostgreSQL server exists in the sandbox — no internal details are leaked by the error handler.

## Sandbox workarounds (documented, do not affect production)

- npm installs used `--ignore-scripts` because the sandbox egress proxy aborts Prisma's engine-binary download inside postinstall; the two engine files (schema-engine + libquery_engine for `debian-openssl-3.0.x`) were fetched with curl into `node_modules/@prisma/engines/`, and `PRISMA_SCHEMA_ENGINE_BINARY` / `PRISMA_QUERY_ENGINE_LIBRARY` env vars point Prisma at them. On a normal network, plain `npm install` + `prisma generate` works untouched.
- Prisma was pinned to **6.19** (task allowed latest stable): Prisma 5's SQLite connector rejects `Json` fields, Prisma 6 supports them, which keeps the SQLite smoke mirror faithful to the PostgreSQL schema.

## Not tested (honest limitations)

- Real PostgreSQL migration run (no server in sandbox) — schema validated; `docker-compose.yml` + migrate commands provided.
- Cloudinary uploads and real SMTP delivery (no credentials) — code paths fall back to local disk / console logging and are env-gated.
- Browser-level UI click-through of the wired pages — verified by production build + typecheck + API contract tests instead.
