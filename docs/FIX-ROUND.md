# SASS-Coach — Fix Round: Dead Links (2026-11-27)

Fixes the three dead links documented in the QA delivery's Known-Issues.pdf. Backend support already existed (forgot/reset password endpoints, `GET /blog/:slug`); only the frontend routes were missing.

## Changes

| # | Fix | Files |
|---|---|---|
| 1 | **Forgot password page** — email form (RHF + Zod) → `POST /auth/forgot-password`; success state honestly says a reset link was sent *only if the email is registered* (the endpoint always returns 200 by design; in dev the mailer falls back to a server-side console log, and the UI promises nothing more) | NEW `app/auth/forgot-password/page.tsx` |
| 2 | **Reset password page** — reads `?token=` from the URL (Suspense-wrapped `useSearchParams`), new password + confirmation with match/length validation (min 8, matching backend) → `POST /auth/reset-password` → success toast + redirect to `/auth/login`; missing token renders an Arabic invalid-link state with a link to request a new one | NEW `app/auth/reset-password/page.tsx` |
| 3 | **Blog article detail page** — fetches `GET /blog/:slug`, renders title, excerpt, cover, category, tags, author, date, views and paragraph-split content in the existing blog visual style; loading skeleton, retryable error state, and an Arabic not-found state for unknown slugs | NEW `app/blog/[id]/page.tsx` |
| 4 | **Footer coach-login link** — pointed to `/coach/login` (404); now points to `/auth/login` (role-based redirect already sends coaches to `/coach/dashboard`) | `components/shared/footer.tsx` |

**Blog card links needed no change:** the Round-1 wiring in `app/blog/page.tsx` already maps each card's `id` to `post.slug || post.id`, and the detail route resolves the slug against `GET /blog/:slug` — the route simply didn't exist.

## Verification (real runs, this session)

- `npx tsc --noEmit` — clean, exit 0.
- `npm run build` — OK; **43 routes** including `/auth/forgot-password`, `/auth/reset-password`, `/blog/[id]`.
- Backend smoke — `cd server && npm run smoke` → **14 passed, 0 failed** (unchanged).
- Production servers (frontend :3000 + API :4000 on a freshly seeded SQLite mirror):
  - `GET /auth/forgot-password` → 200 · `GET /auth/reset-password?token=…` → 200 · `GET /blog/how-to-burn-fat-scientifically` → 200 (seeded post) · `/coach/login` no longer linked anywhere (grep: 0 references).
  - **Full reset flow at API level:** `POST /auth/forgot-password` (trainee1) → reset token created and logged server-side by the dev console fallback (64-char token) → `POST /auth/reset-password` → `{reset: true}` → login with the **new** password succeeded → reusing the same token rejected (**400**).
- Browser re-capture (Playwright, 10 new screenshots, all HTTP 200, 0 page errors, no horizontal overflow): forgot-password form + real-API success state, reset-password form + invalid-link state, blog detail (seeded post rendered with real title/category/tags) + not-found state — desktop 1920×1080 and mobile 390×844 / 360×800.

## Delivery updates

- Screenshots: 91 → **101 PNGs**; `SASS-COACH-SCREENSHOTS.zip` rebuilt (113 entries, ~16 MB).
- `Known-Issues.pdf` — dead-links item removed from open issues, recorded under Resolved.
- `QA-Testing-Report.pdf` — new section 8 documenting this fix round; `Features-Checklist.pdf` — forgot/reset flow and blog detail now PASS.
- Delivery `README.md` inventory updated; `SASS-COACH-PROJECT.zip` rebuilt with the same exclusions as before.
