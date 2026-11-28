# SASS-Coach — منصة تدريب أونلاين متكاملة

Full-stack online coaching platform: **Next.js 13** frontend (Arabic RTL, Cairo font, orange identity) + standalone **Express/TypeScript/Prisma/PostgreSQL** backend in `server/`, with role-based dashboards for Trainee / Coach / Admin.

- Phase 1/2 analysis & architecture: [`docs/ANALYSIS.md`](docs/ANALYSIS.md)
- API reference: [`docs/API.md`](docs/API.md) + live Swagger at `http://localhost:4000/api/docs`
- Test evidence: [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md)

## Project layout

```
app/ components/ store/ lib/     Next.js frontend (existing design, preserved)
lib/api.ts                       typed API client (auto-refresh on 401)
components/shared/auth-provider.tsx   session bootstrap → hydrates the Zustand store
server/                          Express + Prisma backend (see server/README.md)
docker-compose.yml               PostgreSQL for local development
```

## 1) Database (PostgreSQL via Docker)

```bash
docker compose up -d db
```

Creates `sass_coach` on `localhost:5432` (user/pass: `postgres`/`postgres`).
No Docker? Use any hosted Postgres (Neon / Supabase) and put its URL in `server/.env`.

## 2) Backend

```bash
cd server
cp .env.example .env     # DATABASE_URL, JWT secrets, CORS_ORIGIN=http://localhost:3000
npm install
npm run prisma:generate
npm run prisma:migrate   # creates tables (or npm run prisma:push)
npm run seed
npm run dev              # API on http://localhost:4000 — Swagger: /api/docs
```

## 3) Frontend

```bash
# from the project root
cp .env.local.example .env.local   # optional — default API URL is http://localhost:4000/api
npm install
npm run dev                        # http://localhost:3000
```

Environment variables:

| Var | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | frontend | API base URL (default `http://localhost:4000/api`) |
| `DATABASE_URL` | server | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | server | token signing secrets |
| `CORS_ORIGIN` | server | allowed frontend origin(s), comma-separated |
| `CLOUDINARY_*` | server | optional — image/file hosting (local `server/uploads` otherwise) |
| `SMTP_*` | server | optional — real email sending (console-log fallback otherwise) |

## Seed accounts (development only — change before production)

| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@sass-coach.com` | `Admin@12345` |
| Coach | `coach@sass-coach.com` | `Coach@12345` |
| Trainee | `trainee1@sass-coach.com` | `Trainee@12345` |
| Trainee | `trainee2@sass-coach.com` | `Trainee@12345` |

Seed data: 3 packages (الأساسية 299 / الاحترافية 499 / النخبة 799 ر.س), coupon `WELCOME10` (−10%), a sample workout + nutrition plan, one published blog post, achievements, platform settings, one ACTIVE subscription with an admin-confirmed manual payment, and one PENDING subscription.

## Payments policy

Subscriptions are created with **PENDING** payments. A payment is only ever marked `CONFIRMED` by an admin (`POST /api/payments/:id/confirm`, e.g. after verifying a bank transfer) or by a real gateway webhook — never automatically. Revenue figures count confirmed payments only.

## Tests

```bash
cd server
npm test          # vitest unit tests (password hashing, coupon & calorie utils)
npm run smoke     # end-to-end curl smoke test (SQLite mirror of the schema — no Postgres needed)
npm run build     # tsc

cd ..             # frontend
npm run build     # Next.js production build
```

## Deployment

- **Frontend:** Vercel — set `NEXT_PUBLIC_API_URL` to the deployed API.
- **API:** Render/Railway (persistent Node service). Vercel serverless is a poor fit for this Express listener — see `server/README.md`.
- **Database:** Neon or Supabase Postgres; run `npx prisma migrate deploy` on release.
- **Uploads:** configure Cloudinary in production.

## Notes

- `lib/supabase.ts` was **removed**: it was never imported anywhere (the old Supabase SQL migration in `supabase/` remains only as a historical domain blueprint). The platform now runs entirely on the Express/Prisma backend.
- The AI Coach page remains a client-side assistant UI (no LLM key configured); the calorie calculator is pure client-side math.
- Dashboards show a "بيانات تجريبية" (demo data) badge whenever the API is unreachable and static fallback content is displayed.
