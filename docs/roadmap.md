# Roadmap

Task board for the courses platform. Every task links to the business user stories in
[`docs/user-stories/`](./user-stories/). How a story is built lives in
[`docs/technical-design/`](./technical-design/) — this page stays a board.

## Legend

| Status        | Meaning                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `Pending`     | Not started.                                                                                                                             |
| `In progress` | Actively being built.                                                                                                                    |
| `Blocked`     | Started (or ready) but cannot move until a dependency or external decision is resolved. Reason **must** be written in the Notes section. |
| `Done`        | Merged, tested and usable.                                                                                                               |

Rules:

- A task that is `Blocked` must have an entry in [Notes](#notes) explaining why and what unblocks it.
- `Depends on` lists tasks that must be `Done` (or usable) before this one can finish.
- A task may cover several user stories, and a story may be split across several tasks, but prefer a
  story with at most one task.
- Task and story ids are append-only: a new task takes the next free id and is placed in the phase it
  belongs to, so ids are not always in reading order.

---

## Phase 1 — MVP

| #     | Task                                                                                                                     | Story                                                                                                                        | Status  | Depends on          |
| ----- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------- |
| T-001 | File upload service                                                                                                      | [005](./user-stories/005-file-upload.md)                                                                                     | Done    | —                   |
| T-002 | Email service                                                                                                            | [006](./user-stories/006-email-service.md)                                                                                   | Done    | —                   |
| T-003 | Users CRUD + get profile (roles: student, teacher, academy moderator, admin, super admin)                                | [001](./user-stories/001-users.md)                                                                                           | Done    | T-001               |
| T-004 | Authentication — email/password login, refresh token, JWT + Redis session id, auth guard                                 | [002](./user-stories/002-login.md)<br>[003](./user-stories/003-authN.md)                                                     | Done    | T-003               |
| T-005 | Authorization — roles guard, permissions, admin permission groups (RBAC)                                                 | [004](./user-stories/004-authZ.md)                                                                                           | Done    | T-004               |
| T-006 | Resumable video upload — multipart, progress, pause, continue after a reload                                             | [007](./user-stories/007-video-upload.md)                                                                                    | Done    | T-041               |
| T-007 | Course creation — courses, modules, lectures, Markdown editor with images                                                | [008](./user-stories/008-course-authoring.md)                                                                                | Done    | T-005, T-038, T-039 |
| T-008 | Course publish (instant) + revert to draft while unpurchased                                                             | [009](./user-stories/009-course-publishing.md)                                                                               | Done    | T-007               |
| T-009 | Ledger module in `apps/api` over Formance — transactions, reverts, metadata, balances, admin endpoints                   | [010](./user-stories/010-wallets.md)<br>[09](./technical-design/09-finance-service.md)                                       | Done    | T-005               |
| T-010 | Student saved list + owned list                                                                                          | [011](./user-stories/011-student-course-lists.md)                                                                            | Done    | T-008               |
| T-011 | Stripe billing — the real payment of a purchase                                                                          | [012](./user-stories/012-course-purchase.md)                                                                                 | Pending | T-043, T-009        |
| T-012 | PayPal payout — wallet withdrawal (teacher, academy & student)                                                           | [013](./user-stories/013-wallet-withdrawal.md)                                                                               | Pending | T-009, T-050        |
| T-013 | Course progress tracker (lecture completion unlocks the next item + overall %)                                           | [014](./user-stories/014-progress-tracking.md)                                                                               | Done    | T-010               |
| T-014 | Refund request and review, without money movement                                                                        | [015](./user-stories/015-refunds.md)                                                                                         | Done    | T-043               |
| T-015 | Course close (hidden for everyone except students who already purchased)                                                 | [034](./user-stories/034-course-closing.md)                                                                                  | Done    | T-008, T-010        |
| T-034 | Course analytics for teacher & admin (owners, purchases, refunds, anonymized transactions, per-lecture completion)       | [031](./user-stories/031-course-analytics.md)                                                                                | Pending | T-043, T-013, T-014 |
| T-035 | IAM refactor — `iam/` module with one facade, one global `@Auth` guard, rotating refresh tokens, sessions for every role | [003](./user-stories/003-authN.md)<br>[004](./user-stories/004-authZ.md)                                                     | Done    | T-005               |
| T-038 | Client header, profile page, read-only pages with edit dialogs, public home                                              | [001](./user-stories/001-users.md)<br>[035](./user-stories/035-academy-staff.md)<br>[037](./user-stories/037-search.md)      | Done    | T-026               |
| T-039 | Private files, MP4 in one request, limits, clean-up of unused files                                                      | [005](./user-stories/005-file-upload.md)<br>[007](./user-stories/007-video-upload.md)                                        | Done    | T-001               |
| T-040 | Search, home courses, public teacher and academy pages                                                                   | [037](./user-stories/037-search.md)                                                                                          | Done    | T-008               |
| T-041 | Upload service as its own app with its own database                                                                      | [005](./user-stories/005-file-upload.md)                                                                                     | Done    | T-039               |
| T-042 | Platform fee for teachers and academies, teacher shares, stored split                                                    | [038](./user-stories/038-platform-fee.md)<br>[024](./user-stories/024-academy-course-workflow.md)                            | Done    | T-007               |
| T-043 | Purchase without payment — pending purchase, access, free courses                                                        | [012](./user-stories/012-course-purchase.md)                                                                                 | Done    | T-008, T-010, T-042 |
| T-050 | Wallets — real purchase and refund movements, paying with the wallet, own wallet page                                    | [010](./user-stories/010-wallets.md)<br>[012](./user-stories/012-course-purchase.md)<br>[015](./user-stories/015-refunds.md) | Pending | T-009, T-011, T-014 |

## Phase 2 — Teacher Platform & Monetization

| #     | Task                                                                               | Story                                           | Status  | Depends on          |
| ----- | ---------------------------------------------------------------------------------- | ----------------------------------------------- | ------- | ------------------- |
| T-016 | Banners (image + optional link to teacher profile or course, shown in home swiper) | [016](./user-stories/016-banners.md)            | Pending | T-001, T-005        |
| T-017 | OAuth login                                                                        | [033](./user-stories/033-oauth-login.md)        | Pending | T-004               |
| T-018 | Password reset / forgot password                                                   | [032](./user-stories/032-password-reset.md)     | Done    | T-002, T-004        |
| T-036 | Email confirmation — link, alert, and limits for unconfirmed users                 | [036](./user-stories/036-email-confirmation.md) | Done    | T-018               |
| T-019 | Teacher website (per-teacher site with only his courses)                           | [017](./user-stories/017-teacher-website.md)    | Pending | T-008               |
| T-020 | Exclusive content (tenant-scoped accounts on the teacher website)                  | [018](./user-stories/018-exclusive-content.md)  | Pending | T-019               |
| T-021 | Teacher plans — free / website / exclusive, platform fee per plan                  | [019](./user-stories/019-teacher-plans.md)      | Pending | T-019, T-020, T-042 |
| T-022 | Multi-currency (course currency, viewing currency, wallet balance per currency)    | [020](./user-stories/020-multi-currency.md)     | Pending | T-011, T-050        |
| T-023 | Offers & coupons (system-created vs teacher-created, first-purchase or all)        | [021](./user-stories/021-offers-coupons.md)     | Pending | T-011               |
| T-046 | Video streaming (HLS) through a streaming service                                  | [007](./user-stories/007-video-upload.md)       | Pending | T-006               |

## Phase 3 — Academies

| #     | Task                                                                                            | Story                                                                                        | Status  | Depends on          |
| ----- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------- | ------------------- |
| T-024 | Academy sign up, creating an academy, academies in the profile                                  | [022](./user-stories/022-academy-accounts.md)                                                | Done    | T-003, T-036        |
| T-025 | Academy plans + academy size tiers (≤10, ≤50, >50 teachers) with website/exclusive add-ons      | [023](./user-stories/023-academy-plans.md)                                                   | Pending | T-021, T-024        |
| T-026 | Academy members — owner, moderators and teachers, invitations, leaving and removal, admin pages | [035](./user-stories/035-academy-staff.md)                                                   | Done    | T-024               |
| T-037 | Academy wallet                                                                                  | [035](./user-stories/035-academy-staff.md)                                                   | Pending | T-026, T-050        |
| T-027 | Academy course workflow — teacher authors, academy staff set the price and publish              | [024](./user-stories/024-academy-course-workflow.md)                                         | Done    | T-026, T-007, T-042 |
| T-044 | Earnings and profit pages for teachers and academies                                            | [024](./user-stories/024-academy-course-workflow.md)<br>[010](./user-stories/010-wallets.md) | Pending | T-050, T-027        |

## Technical tasks

| #     | Task                                                                              | Design                                              | Status  | Depends on |
| ----- | --------------------------------------------------------------------------------- | --------------------------------------------------- | ------- | ---------- |
| T-045 | Outbox events between modules                                                     | [12](./technical-design/12-services-and-modules.md) | Done    | —          |
| T-047 | App tokens between services; internal and external API per module (discuss first) | [12](./technical-design/12-services-and-modules.md) | Pending | —          |
| T-048 | Central access control (discuss first)                                            | [10](./technical-design/10-resource-access.md)      | Pending | —          |
| T-049 | One datasource per module; academies move into iam                                | [12](./technical-design/12-services-and-modules.md) | Done    | T-045      |

## Phase 4 — Live Courses & Assignments

| #     | Task                                                                             | Story                                                | Status  | Depends on   |
| ----- | -------------------------------------------------------------------------------- | ---------------------------------------------------- | ------- | ------------ |
| T-028 | Live courses — schedule, booking, delivery, recorded sessions                    | [025](./user-stories/025-live-courses.md)            | Pending | T-011, T-006 |
| T-029 | Publish a finished live course as a regular course (previous buyers keep access) | [026](./user-stories/026-live-course-to-recorded.md) | Pending | T-028        |
| T-030 | MCQ assignments per lecture with grades (non-blocking for progress)              | [027](./user-stories/027-mcq-assignments.md)         | Pending | T-013        |

## Phase 5 — AI

| #     | Task                                                  | Story                                               | Status  | Depends on   |
| ----- | ----------------------------------------------------- | --------------------------------------------------- | ------- | ------------ |
| T-031 | AI lecture assistant (ask, summarize, hint, explain)  | [028](./user-stories/028-ai-lecture-assistant.md)   | Pending | T-007        |
| T-032 | Written assignments graded by AI                      | [029](./user-stories/029-ai-written-assignments.md) | Pending | T-030, T-031 |
| T-033 | Support chat bot for guests & users + support tickets | [030](./user-stories/030-support-chatbot.md)        | Pending | T-031        |

---

## Order of work

1. T-038, client header, profile and read-only pages.
2. T-045, T-039, T-007: courses and lectures.
3. T-008, T-015, T-042, T-027, T-040: publishing, fees and search.
4. T-043, T-010, T-013, T-014: purchase, lists, progress and refunds.
5. T-041, then T-006: the upload service and resumable upload.
6. T-009: the ledger module. It needs none of the steps above, so it can be built at any time before Stripe.
7. T-011, T-050, T-037, T-012: Stripe, the wallets with real purchase and refund movements, and PayPal.
8. T-021, T-025, T-044, T-034: plans, profit and analytics.
9. T-046: video streaming.

**Release rule:** nothing goes to production before T-011. Until then every paid course can be taken for free.

## Notes

Reasons for `Blocked` tasks, open decisions and anything that explains a status. Add an entry
whenever a status changes to `Blocked`, and remove it once the task moves on.

| Task | Note                       |
| ---- | -------------------------- |
| —    | No blocked task right now. |

### Open decisions

- **Streaming service** (T-046): Cloudflare Stream, or AWS MediaConvert with CloudFront, or another one. MP4 with a
  short-lived URL until then.
- **Payout provider** (T-012): PayPal Payouts assumed; teacher payout onboarding flow not designed.
- **Exchange rates** (T-022): which service gives them, and who takes the loss when a rate moves during a purchase.
- **Late payment with a wallet part** (T-050): the purchase expired and the student already spent the returned part.
- **Refund split** (T-014): whether the system fee is refunded in full or partially kept is undecided.
- **Token transport** (T-004): refresh tokens are returned in the JSON body; an httpOnly-cookie
  transport for `apps/web` is deferred and is a controller-level change (`AuthService` never touches
  `Request`/`Response`, so it stays a controller-only change when this is revisited).
- **Frontend catch-up** (T-035): landed on `refactor/auth.frontend`. `ApiClient` is browser-only (token
  in `useAuthStore`, single-flight refresh through a same-origin route handler); httpOnly cookies are
  set only by route handlers and expire with their tokens; pages fetch in the browser. The API needs
  `CORS_ORIGINS`. All sessions are invalidated once on deploy.
- **Rate-limit storage** (T-004): `ThrottlerModule` uses in-memory storage, so limits are per-replica.
  Switch to a Redis-backed store (e.g. `@nest-lab/throttler-storage-redis`, backed by the
  `RedisService` that now exists) before running more than one API instance.
- **`/queues` is unauthenticated** (T-001): Bull Board mounts outside Nest's guard pipeline (it is
  its own Express router mounted directly, not a Nest controller) and needs basic auth or an ingress
  rule before production.

### Current state of the repo

`apps/api` (NestJS), `apps/client` and `apps/admin` (Next.js), `apps/uploads` (upload service), `apps/files` (static
files), `packages/backend` (shared NestJS providers) and `packages/frontend/*`. File upload, users, sign-in,
permissions, password reset, email confirmation and academies are built. `docs/technical-design/schema-drafts/`
holds an older draft schema that nothing imports.
