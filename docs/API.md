# SASS-Coach API — Endpoint Reference

Base URL: `http://localhost:4000/api` · Interactive docs (Swagger UI): `/api/docs` · OpenAPI JSON: `/api/openapi.json`

Conventions: responses are `{ success: true, data }` or `{ success: false, error, code }`. Auth = `Authorization: Bearer <accessToken>` (15 min). Refresh via `POST /auth/refresh` (httpOnly cookie set at login, or `{ refreshToken }` in body) — tokens rotate on every refresh. Roles: `SUPER_ADMIN > ADMIN > COACH > TRAINEE`.

## Auth
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | Creates User + TraineeProfile (6-step form fields); optional `packageId` → PENDING subscription |
| POST | `/auth/login` | public | Returns access + refresh tokens, sets refresh cookie |
| POST | `/auth/refresh` | cookie/body | Rotates refresh token; old token is rejected afterwards |
| POST | `/auth/logout` | auth | Revokes refresh token, clears cookie |
| POST | `/auth/forgot-password` | public | Emails reset link (SMTP or console fallback); always 200 |
| POST | `/auth/reset-password` | public | `{ token, password }`, token valid 1h, stored hashed |
| POST | `/auth/change-password` | auth | Verifies current password |
| GET | `/auth/me` | auth | Current user + profiles |
| PATCH | `/auth/me` | auth | Update profile fields |
| POST | `/auth/me/avatar` | auth | Multipart `avatar` upload → Cloudinary or local |

## Users / Coaches / Trainees
| Method | Path | Access |
|---|---|---|
| GET | `/users?search&role&status&page&limit` | Admin |
| POST | `/users` | Admin |
| GET | `/users/:id` | self / assigned coach / Admin |
| PATCH | `/users/:id` | Admin (role change: Super Admin only; `coachId` assigns a coach) |
| DELETE | `/users/:id` | Admin |
| GET | `/coaches` | public |
| GET | `/coaches/me/trainees` | Coach |
| PATCH | `/coaches/me/profile` | Coach |
| POST | `/coaches/me/assign` `{traineeId}` | Coach |
| GET | `/coaches/:id/trainees` | Admin |
| PATCH | `/coaches/:id/profile` | Admin |
| POST | `/coaches/:id/assign` `{traineeId}` | Staff |
| GET | `/trainees/me/progress` | Trainee |
| GET | `/trainees/:id/progress` | Staff / self — check-ins, weight series, subscriptions |

## Billing
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/packages` | public | Active packages |
| GET | `/packages/all` | Admin | incl. inactive |
| POST/PATCH/DELETE | `/packages[/:id]` | Admin | |
| GET/POST/PATCH/DELETE | `/coupons[/:id]` | Admin | |
| POST | `/coupons/validate` | auth | `{ code, amount }` → discount result |
| POST | `/subscriptions` | auth | Creates subscription + **PENDING** payment (coupon applied) |
| GET | `/subscriptions` | auth | Trainees see only their own |
| POST | `/subscriptions/:id/cancel` | owner/Admin | |
| GET | `/payments` | auth | Coach sees his trainees' payments |
| POST | `/payments/:id/confirm` | Admin | Manual confirmation → payment CONFIRMED + subscription ACTIVE. The only non-gateway path to "paid" |

## Plans & Progress
| Method | Path | Access |
|---|---|---|
| GET | `/workout-plans[?traineeId]` | auth (scoped by role/ownership) |
| GET | `/workout-plans/:id` | owner / author coach / Admin |
| POST/PATCH/DELETE | `/workout-plans[/:id]` | Staff — nested `days[].exercises[]`; PATCH with `days` replaces the tree |
| GET/POST/PATCH/DELETE | `/nutrition-plans[/:id]` | same pattern — nested `meals[].foods[]` |
| GET | `/check-ins[?traineeId]` | auth (scoped) |
| POST | `/check-ins` | Trainee |
| POST | `/check-ins/:id/feedback` | Staff |
| DELETE | `/check-ins/:id` | owner / assigned coach / Admin |
| GET/POST | `/progress-photos` | Trainee creates; scoped reads |
| POST | `/progress-photos/upload` | Trainee — multipart `photo` |
| DELETE | `/progress-photos/:id` | owner / assigned coach / Admin |

## Communication & Content
| Method | Path | Access |
|---|---|---|
| GET/POST | `/conversations` | auth |
| GET/POST | `/conversations/:id/messages` | participants/Admin (GET marks incoming as read) |
| GET | `/notifications` | auth (own) |
| POST | `/notifications` | Admin |
| PATCH | `/notifications/:id/read` · POST `/notifications/read-all` | auth |
| POST | `/contact` | public |
| GET/PATCH/DELETE | `/contact[/:id]` | Admin |
| GET | `/blog` · GET `/blog/:slug` | public (slug view increments views) |
| GET | `/blog/admin/all` | Admin |
| POST/PATCH | `/blog[/:id]` | Staff · DELETE: Admin |
| GET | `/stories` | public · admin CRUD under `/stories/admin/all` + POST/PATCH/DELETE |
| GET | `/achievements` · GET `/achievements/mine` | public / auth |
| POST/PATCH/DELETE | `/achievements[/:id]` · POST `/achievements/:id/award` | Admin / Staff |
| GET | `/settings` · GET `/settings/:key` | public |
| PUT | `/settings` | Admin — `{ key: value }` upserts |

## Analytics
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/admin/stats` | Admin | totals, active/pending/expired subs, **revenue = CONFIRMED payments only**, last-6-months revenue series, package distribution, recent users |
| GET | `/coach/analytics` | Coach | own trainees/plans/check-ins counts |
| GET | `/coach/revenue` | Coach | confirmed revenue from own trainees + payment list |

## System
| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | public |
| GET | `/api/docs` | Swagger UI |
| GET | `/uploads/*` | locally stored uploads (when Cloudinary is not configured) |
