# SASS-Coach — Phase 1 Analysis & Phase 2 Architecture
Date: 2026-11-27 · Analyst: Devy (Senior Full-Stack / Architect)

## 1. What the uploaded project actually is (verified, not assumed)
- **Stack found:** Next.js 13.5.1 (App Router) + React 18 + TypeScript 5.2 + Tailwind 3.3 + shadcn/ui (full Radix set) + Zustand + React Hook Form + Zod + Recharts + Sonner. Arabic RTL, Cairo font, orange primary `hsl(16 100% 50%)`, light default + dark tokens.
- **Size:** 34 pages, 67 components, 109 TS/TSX files.
- **Brand in code:** "FitCoach Pro" — the product is being delivered as **SASS-Coach**; visual identity (orange, Cairo, RTL, layout) is preserved unchanged.
- **Critical finding — there is NO backend integration at all:** zero `fetch`/axios calls, zero `/api` routes. Login, register, contact and calculator use fake `setTimeout` delays. Every list/stat is a hard-coded array inside the page/component.
- **Unused asset:** `lib/supabase.ts` creates a Supabase client that is *never imported anywhere*. A complete 912-line Supabase SQL migration exists (19+ tables + RLS policies) but is wired to nothing. It is an excellent domain blueprint and was used as the basis for the Prisma schema.
- **Dashboards already exist in UI form** for all three roles (trainee `/dashboard`, coach `/coach/dashboard`, admin `/admin/dashboard`) — so the task is wiring + completing them, not creating them from scratch.

## 2. Page inventory & data needs
| Area | Routes | Backend entities needed |
|---|---|---|
| Marketing | `/`, `/about`, `/results`, `/blog`, `/faq`, `/contact`, `/calculator`, `/privacy`, `/terms` | Packages, BlogPost, SuccessStory, FAQ/Settings, ContactMessage |
| Auth | `/auth/login`, `/register` (6-step onboarding: personal, body, health, lifestyle, training, goal) | User, TraineeProfile (health fields included) |
| Trainee | `/dashboard` + nutrition, training, progress, messages, achievements, ai-coach, settings | NutritionPlan/Meal, WorkoutPlan/Day/Exercise, CheckIn, ProgressPhoto, Conversation/Message, Achievement, Subscription |
| Coach | `/coach/dashboard` + training-programs, nutrition-plans, messages, analytics, revenue, settings | Own trainees, plans he authors, payments/revenue aggregates |
| Admin | `/admin/dashboard` + clients, coaches, packages, payments, blog, notifications, settings | Everything + stats, Coupon, PlatformSettings |

## 3. Mock-data hotspots (must be replaced with real APIs)
`admin/clients`, `admin/coaches`, `admin/packages`, `admin/blog`, `blog`, `components/dashboard/*-dashboard-home.tsx` (all stats/charts/lists), pricing/testimonials/transformations marketing sections, trainee & coach sub-pages.

## 4. User flows
Register (6 steps) → Trainee profile created → Admin/Coach assigns coach + package → Subscription (manual/pending payment record; **no fake payment success**) → Coach builds workout + nutrition plans → Trainee logs weekly check-ins (weight, measurements, photos) → Coach feedback → Messages both ways → Notifications → Achievements. Admin oversees users, coaches, packages, coupons, payments, blog, stories, settings.

## 5. Roles & RBAC (enforced in backend middleware, not just UI)
`SUPER_ADMIN > ADMIN > COACH > TRAINEE` (existing `client` maps to TRAINEE, with alias kept in API types).
- Trainee: own profile/plans/check-ins/messages only (ownership checks on every route).
- Coach: own profile, *his* trainees only, plans he authors, his revenue.
- Admin: users/packages/coupons/blog/stories/settings/stats. Super Admin: + role changes & deletes.

## 6. Architecture decision (documented)
The request specified a standalone **Express + TypeScript + Prisma + PostgreSQL** backend. Kept exactly that as a separate `server/` app (modular: routes → controllers → services → Prisma; Zod validators; JWT access 15m + rotating refresh 30d httpOnly cookie; bcryptjs; helmet; cors; rate-limit; pino logging; central error handler; Cloudinary optional with local-disk fallback; Nodemailer optional with console fallback; Swagger at `/api/docs`). The Next.js frontend talks to it via `NEXT_PUBLIC_API_URL` through a typed API client + AuthProvider that hydrates the existing Zustand store — existing components/store shape were preserved.
Payments: subscription + payment records with `PENDING` status and a provider abstraction — **no payment is ever marked paid without a real gateway callback** (per instructions).

## 7. Database (Prisma/PostgreSQL)
Models: User, TraineeProfile, CoachProfile, Package, Coupon, Subscription, Payment, WorkoutPlan, WorkoutDay, Exercise, ExerciseLibrary, NutritionPlan, Meal, Food, CheckIn, ProgressPhoto, Conversation, Message, BlogPost, SuccessStory, Achievement, TraineeAchievement, Notification, ContactMessage, PlatformSetting, RefreshToken. Enums for role/status/goal/activity; indexes on foreign keys, email, slug, status; cascade rules per ownership; unique constraints on email/slug/coupon code.

## 8. Known limitations / honest notes
- No PostgreSQL server exists in this sandbox, so the automated smoke test runs the *same* Prisma schema mirrored to SQLite locally; the shipped schema targets PostgreSQL and `docker-compose.yml` + migration commands are provided for production.
- AI Coach page stays a client-side assistant UI (no LLM key) — it is not presented as a real AI backend.
- Calculator is pure math (BMR/TDEE) and stays client-side, now using the shared validated util.
