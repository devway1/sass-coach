# SASS-Coach — Dev Round 2 (2026-11-27)

Scope: everything left NOT TESTED / unwired after Round 1 + QA Round 1: brand unification, remaining Admin sections, remaining Trainee pages, remaining Coach pages, Vercel + Cloudinary deploy prep. Pattern unchanged from Round 1: real API data when logged in and the API is up, honest static fallback with the demo-data badge, loading/empty/error states, Arabic toasts. Visual identity untouched.

## 1. Brand unification — DONE
`FitCoach` / `FitCoach Pro` → `SASS-Coach` in all `.tsx` under `app/` and `components/` (verified: grep = 0 matches): dashboard layouts (admin/coach/trainee), navbar, footer, login, register, about, privacy, terms, admin settings default. Flame icon, colors, layout unchanged.
Remaining `fitcoach` strings are **email addresses only** (`info@fitcoach.pro` in contact/privacy/footer, `support@fitcoach.com` settings default) — left as-is rather than inventing new addresses; replace when real SASS-Coach mailboxes exist.

## 2. Admin — DONE
| Page | Endpoints | Notes |
|---|---|---|
| `admin/dashboard/payments` | `GET /payments?limit=100`, `POST /payments/:id/confirm` | Real statuses (CONFIRMED/PENDING/FAILED/REFUNDED) with Arabic badges; revenue card = CONFIRMED only; confirm button rendered **only** for PENDING rows, behind an AlertDialog; trainee attempting confirm gets 403 (verified). Backend field is `method`, read as `paymentMethod \|\| method`. |
| `admin/dashboard/notifications` | `GET /notifications`, `GET /users?limit=100`, `POST /notifications` (per user), `PATCH /notifications/:id/read` | API has **no broadcast and no delete**: the create form picks one recipient or "all users" (loops one POST per user, toast reports sent count); delete UI removed with an honest in-page note instead of a fake action. List = admin's own notifications. |
| `admin/dashboard/settings` | `GET /settings`, `PUT /settings` | General tab loads/saves `{siteName, platformName, supportEmail, phone, city, description, maintenanceMode}`; parser handles both object-map (actual backend shape) and `{key,value}` rows; save refuses to fake success when the server is offline. |
| `admin/dashboard/clients` + `coaches` | `PATCH /users/:id {role}` / `{isActive}` | Added role-change submenu (TRAINEE/COACH/ADMIN) next to the Round-1 status toggle. Backend enforces SUPER_ADMIN-only for role changes; 403 is caught with the toast «تغيير الدور يتطلب صلاحية Super Admin». |

## 3. Trainee — DONE
| Page | Endpoints | Notes |
|---|---|---|
| `dashboard/training` | `GET /workout-plans` | Active plan, weekly schedule from `days[]`, day selector (chips + clickable week rows), exercises from the nested API shape (defensive `name \|\| dayName`, Json muscleGroups). |
| `dashboard/nutrition` | `GET /nutrition-plans` | Active plan summary + meals/foods; macro bars now computed from real plan values (4/4/9 kcal/g). Meal edit/delete buttons give honest toasts (changes go through the coach) — the API has no trainee-side meal editing. Meal-logs tab remains static demo (no backend resource for daily meal logs). |
| `dashboard/messages` | `GET /auth/me`, `GET /conversations`, `POST /conversations {}`, `GET/POST /conversations/:id/messages` | Real send/receive; auto-creates a conversation with the assigned coach when none exists; handles the real `{conversation, messages}` envelope. |
| `dashboard/achievements` | `GET /achievements`, `GET /achievements/mine` | Merged earned state + dates; stats (points, earned count, completion %, rank) recomputed from real data. |
| `dashboard/settings` | `GET /auth/me`, `PATCH /auth/me`, `POST /auth/change-password` | Profile load/save (schema-allowed fields only; email shown disabled), password change with validation, logout now clears tokens and redirects. |
| `components/dashboard/client-dashboard-home` | `GET /subscriptions`, `GET /check-ins`, `GET /workout-plans` | Real overlay via `Promise.allSettled`: active package + end date in the header badge (honest "no active subscription" state), latest check-in weight driving the goal-progress math, active plan title/day in the training tab. |

## 4. Coach — DONE
| Page | Endpoints | Notes |
|---|---|---|
| `coach/dashboard/training-programs` | `GET /workout-plans`, `GET /coaches/me/trainees`, `POST /workout-plans`, `DELETE /workout-plans/:id` | Create dialog matches `workoutPlanSchema` exactly (trainee select, daysPerWeek 1–7, repeatable day builder; exercises text parsed into `{name, sets:3, reps:'12'}`); delete behind ConfirmDeleteDialog. |
| `coach/dashboard/nutrition-plans` | `GET /nutrition-plans`, `POST /nutrition-plans`, `DELETE /nutrition-plans/:id` | Same pattern; meals as repeatable rows with optional foods text → `foods[{name, quantity:1, unit:'g'}]`. |
| `coach/dashboard/messages` | `GET /auth/me`, `GET /conversations`, `GET/POST /conversations/:id/messages` | Conversations + reply; mine = `senderId === myId`. |
| `coach/dashboard/analytics` | `GET /coach/analytics` | The 4 stat cards are real (trainees, workout plans, nutrition plans, check-ins). Charts stay static except the growth chart's last bar, which uses the real trainees count. |
| `coach/dashboard/revenue` | `GET /coach/revenue` | Real total (CONFIRMED only, labeled as such), confirmed-count card, payments table incl. package name. Charts remain static. |
| `components/dashboard/coach-dashboard-home` | `GET /coaches/me/trainees`, `GET /coach/analytics` | Real clients table + counts overlay; API returns no per-trainee progress/last-checkin, so those cells honestly show 0 / "—" instead of invented numbers. |

## 5. Deploy prep — DONE (code only; live deploy is the user's step)
- **Vercel:** new `server/api/index.ts` exports the Express app (`createApp()`) without `listen()`; `server/vercel.json` rewritten to the modern format (build = `prisma generate && tsc`, function `api/index.ts` maxDuration 60, catch-all rewrite). `server/tsconfig.json` excludes `api/` (@vercel/node transpiles it); the normal `npm run build` + `dist/src/index.js` node entry is unchanged and verified. `server/README.md` → "Deploy to Vercel" section: root directory `server/`, exact env names from `config/env.ts` (`DATABASE_URL` pooled Neon/Supabase, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `REFRESH_TOKEN_DAYS`, `CORS_ORIGIN`, `APP_URL`, `NODE_ENV`), Cloudinary checklist, optional SMTP, `prisma migrate deploy` run separately against production Postgres, and serverless caveats (local uploads are ephemeral → Cloudinary required in production; refresh cookie is host-only `SameSite=Lax` path `/api/auth`, with the client's stored-refresh-token body fallback for cross-domain use).
- **Cloudinary:** verified already unified — avatar upload (`POST /auth/me/avatar`) and progress-photo upload (`POST /progress-photos/upload`) both go through the same multer middleware + `storeFile()` helper in `server/src/utils/upload.ts` (Cloudinary when the 3 env vars are set, else local `/uploads`). No code change needed. Live Cloudinary delivery still NOT tested (no credentials — user's account step).

## 6. Verification (fresh runs, this round)
- Root `npx tsc --noEmit`: **0 errors**. Root `npm run build`: **success, all routes compiled** (40 routes incl. every rewired page).
- Server `npm run build` (PostgreSQL client, shipped state): **exit 0**.
- `cd server && npm test`: **10/10 passed**. `npm run smoke`: **14/14 passed** (Round-1 suite, unchanged).
- **Extended Round-2 API checks: 29/29 passed** against the seeded SQLite mirror, exercising exactly the calls the new UI makes: payments list shape + trainee-confirm 403 + admin confirm → CONFIRMED; notification create → trainee receives → mark-read; settings PUT→GET round-trip (`siteName: SASS-Coach`); role/status PATCH (coach 403, admin OK); trainee workout/nutrition nested shapes; achievements + mine; subscriptions include package; `/auth/me` profile shape; conversation create → trainee message → coach reads → coach replies; coach trainees/analytics/revenue shapes; coach POST workout plan with the UI's exact payload → DELETE 200; coach POST nutrition plan; avatar upload returns a local-fallback URL.

## 7. Remaining / not wired, with reasons
- **Charts** on coach analytics/revenue and parts of coach home: still static demo series — the API exposes aggregate counts and payment lists, not time-series; inventing a series would be fake data. Endpoints needed: monthly series per coach.
- **Trainee meal-logs tab** (nutrition page): no backend resource exists for daily meal logging.
- **Admin notifications delete / true broadcast**: no backend endpoints; UI loops per-user sends and omits delete honestly.
- **Contact-messages admin inbox, stories admin UI, coupons admin UI**: backend endpoints exist (`/contact`, `/stories`, `/coupons`) but there were no corresponding pages in the Round-2 page list; admin blog + packages pages (Round 1) already cover part of content management.
- **Brand email addresses** (`info@fitcoach.pro`): await real SASS-Coach mailboxes.
- **Live deploy + live Cloudinary/SMTP**: require the user's Vercel/hosted-Postgres/Cloudinary accounts — prepped in code and README, not executed.
- PostgreSQL migrations still not run against a real Postgres (no Postgres in sandbox; SQLite mirror used for all runtime tests, same schema).
