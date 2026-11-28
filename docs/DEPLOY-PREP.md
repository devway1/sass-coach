# SASS-Coach — Deploy Prep & Postman Collection (2026-11-28)

## Postman collection
- Files: `~/workspace/sass-coach/SASS-COACH-Postman-Collection.json` +
  `SASS-COACH-Postman-Environment.json` (both JSON-validated with `JSON.parse`).
- **93 API endpoints** exist (92 Express routes counted in `server/src/routes/*.ts`
  + `GET /api/health` in `src/app.ts`), matching the expanded rows of `docs/API.md`.
- The collection contains **95 requests**: the 93 endpoints, with `/auth/login`
  intentionally present **3 times** (Admin / Coach / Trainee seed logins, each
  saving tokens via test script). `/api/docs` and `/api/openapi.json` are
  browser/JSON utilities, not API requests, and `/uploads/*` is static file
  serving — none of the three is a Postman request; that is the only
  reconciliation difference vs. the API.md "System" rows.
- Login/Register/Refresh test scripts save `accessToken`, `refreshToken` (and
  `userId`) into environment variables automatically. Environment ships 22
  variables: `baseUrl=http://localhost:4000/api` + token/id placeholders.

## Vercel prep — verified 2026-11-28
- `server/api/index.ts` default-exports the Express app from `createApp()`
  without `listen()` — correct for `@vercel/node`. `server/vercel.json` parses
  as valid JSON (build: `prisma generate && tsc`, function maxDuration 60,
  catch-all rewrite to the function).
- `npm run build` (tsc) — **clean, exit 0**.
- **Serverless-entry simulation (real run):** booted the app by importing
  `server/api/index.ts` itself (via tsx) against a seeded SQLite mirror DB and
  verified over HTTP:
  - `GET /api/health` → 200 `{ status: "ok", service: "sass-coach-api" }`
  - `GET /api/admin/stats` without token → **401**
  - `POST /api/auth/login` (seed admin) → token issued
  - `GET /api/admin/stats` with token → real data (4 users, revenue 499 =
    CONFIRMED payments only)
  - `GET /api/packages` → seeded Arabic packages
  Conclusion: the exact entry Vercel will invoke works end-to-end.
- Added `server/.vercelignore` and `server/DEPLOY-VERCEL.md` (env var table
  with the real names from `src/config/env.ts`, Neon pooled `DATABASE_URL`
  requirement, `prisma migrate deploy` + seed steps, dashboard/CLI deploy
  steps, serverless caveats). After the simulation the workspace was restored
  to the shipped state (PostgreSQL Prisma client regenerated, sim DB deleted).

## Remaining — needs the user (not done, by design)
1. Connect the Vercel account and import the project with root directory
   `server/` (or run `vercel --prod` from `server/` while logged in).
2. Create the Neon (hosted PostgreSQL) database and set its pooled URL as
   `DATABASE_URL` in Vercel; run `prisma migrate deploy` + `npm run seed`
   against it once.
3. Set the production secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`,
   `CORS_ORIGIN`, `NODE_ENV=production`) and Cloudinary keys for persistent
   uploads.
4. Point the frontend `NEXT_PUBLIC_API_URL` (and the Postman `baseUrl`) at
   `https://<deployment>.vercel.app/api`.
