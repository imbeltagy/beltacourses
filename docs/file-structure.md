# File Structure

Where code goes and why. This is the map; `CLAUDE.md` is the rulebook — it states the conventions in
imperative form for anyone (or anything) writing code, and links here rather than redrawing the tree.

If you are adding a feature and only want the one-line answer, skip to
[Where does X go?](#where-does-x-go).

## The workspace

pnpm + Turborepo. Workspaces: `apps/*`, `packages/*`, `packages/frontend/*` and `seed`. The third
exists so the frontend packages can sit together one level down.

```
apps/
├── api/                  NestJS 11 HTTP app          :3000  (one Prisma schema per module)
├── client/               Next.js 16 public frontend  :3001
├── admin/                Next.js 16 staff panel      :3002
├── uploads/              NestJS 11 upload service    :3005  (own Prisma schema and database)
└── files/                Express static file server  :3004  (standalone, no @repo/* deps)
packages/
├── backend/              @repo/backend               shared NestJS providers
├── frontend/
│   ├── common/           @repo/frontend              design system + non-React utils
│   ├── features/         @repo/frontend-features     pages, actions, API types
│   └── emails/           @repo/frontend-emails       localized HTML emails (built to dist/)
├── eslint-config/
└── typescript-config/
seed/                     @repo/seed                  seeds the databases of every app
```

Every `@repo/*` package is consumed as **raw TypeScript source**. None of them has a build step,
except `@repo/frontend-emails`, which generates HTML into a git-ignored `dist/`. The
API bundles its packages with webpack; the Next apps bundle theirs via `transpilePackages`. The one
thing that must run before anything compiles is `db:generate` (Prisma codegen), which runs once per
module: `pnpm dlx turbo run db:generate`.

### Export patterns

Each package exposes itself through a wildcard, so adding a directory is enough to make it
importable. **Never edit an `exports` field to add a feature** — if the import does not resolve, the
barrel file is missing, not the map.

| Package                   | `exports`                    | So `X` resolves to                                                            |
| ------------------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| `@repo/backend`           | `"./*": "./src/*/index.ts"`  | `@repo/backend/prisma` → `src/prisma/index.ts`                                |
| `@repo/frontend`          | `"./*": "./src/*/index.tsx"` | `@repo/frontend/components/logo` → `src/components/logo/index.tsx`            |
| `@repo/frontend-features` | `"./*": "./src/*/index.tsx"` | `@repo/frontend-features/pages/auth/login` → `src/pages/auth/login/index.tsx` |

Exact keys beat the wildcard, and exist only where a barrel is `.ts` rather than `.tsx`, or is not a
module at all:

- `@repo/frontend`: `./ui`, `./utils/api-client`, `./utils/auth-store`, `./utils/cookies`, `./styles/theme.css`
- `@repo/frontend-features`: `./api/actions/*`, `./types/*`, `./configs/*`, `./api/route-handlers/*` — these
  are flat files (`src/api/actions/auth/login-action.ts`), not directories with barrels.

A consequence worth knowing: a directory with no `index.tsx` and no exact key is **private to its
package**. `src/hooks/use-query-state.ts` in features is internal for exactly this reason, as are
every page's `components/` and `hooks/` subdirectories.

---

# Backend

## An app feature

`apps/<app>/src/<feature>/`. The upload service's storage feature uses most pieces, so it is the fullest example:

```
apps/uploads/src/storage/
├── storage.controller.ts          HTTP surface for users. Swagger lives here.
├── internal-files.controller.ts   for the API, with an app token
├── storage.module.ts              this app's wiring: imports, providers, exports
├── storage.service.ts             orchestration — the only class that knows both sides exist
├── storage.repository.ts          Prisma, and nothing else
├── s3.adapter.ts                  one external system, and nothing else
├── storage.processor.ts           BullMQ WorkerHost
├── upload.options.ts              multer limits, for every route that takes a file
├── storage.constants.ts           env reads, queue and cron names
├── s3.constants.ts
├── multipart-uploads.*.ts         videos sent to S3 in parts: controller, service, repository, processor, mapper, types
├── storage.mapper.ts              row → response DTO (static toDto / toListDto)
├── guards/                        UploadThrottlerGuard, UploadPartsThrottlerGuard
├── utils/                         the file type, read from its first bytes, and the S3 key
└── dto/
    ├── request/                   validated bodies — class-validator + @ApiProperty
    └── response/                  documented schemas — @ApiProperty + @Expose
```

Around it: `auth/` (the guard and `@Auth()`), `database/` (its Prisma client), `api/` (its calls to the API) and
`health-check/`. Its schema and migrations are in `apps/uploads/prisma/`.

`apps/api/src/storage/` is the API's side of it: `StorageFacade` (the only class other modules use),
`uploads.adapter.ts` (the calls), `storage-events.handler.ts` (links and releases) and the controller the upload
service asks to deliver events. An app can have an event handler like it, a `<feature>.facade.ts` and an
`<feature>.adapter.ts` as needed.

### Features with several resources: `iam/`, `courses/` and `purchases/`

A feature that holds several resources groups its files by kind and keeps each resource's services and
repositories in `modules/<resource>/`. `iam/` holds auth, users, groups and
academies with their members and invitations:

```
apps/api/src/
├── iam/
│   ├── iam.module.ts  iam.facade.ts      wiring; the only class its controllers inject
│   ├── academies.module.ts  academies.facade.ts
│   │                                     the same for academies; its controllers inject the services
│   ├── controllers/                      auth, users, groups, academies, members, invitations, and the
│   │                                     invited person's /invitations and /auth/register/invitation
│   ├── decorators/                       @Auth, @CurrentUser, @AccessResource
│   ├── guards/                           auth.guard (the one global APP_GUARD),
│   │                                     SendInvitationThrottlerGuard
│   ├── access/                           ResourceAccessService, and the academies resolver + policy
│   ├── constants/                        env reads, TTLs, issuer paths, permission catalog
│   ├── types/  utils/  mappers/  dto/
│   ├── prisma/                           schema, migrations and client, see "Databases"
│   └── modules/
│       ├── auth/                         AuthService, SessionService + repository,
│       │                                 PasswordService, PasswordResetService + repository,
│       │                                 EmailConfirmationService + repository
│       ├── user/                         UserService + repository
│       ├── groups/                       GroupsService + repository
│       ├── academy/                      AcademiesService + repository
│       ├── members/                      AcademyMembersService + repository
│       └── invitations/                  AcademyInvitationsService + repository,
│                                         InvitationAnswersService
├── courses/
│   ├── courses.module.ts                 wiring; controllers inject the services
│   ├── courses.facade.ts                 the only class other modules use
│   ├── access/                           the courses resolver + policy, registered with iam
│   ├── prisma/
│   ├── controllers/                      courses, academy courses, modules, lectures, catalogue
│   ├── constants/  types/  utils/  mappers/  dto/
│   └── modules/
│       ├── course/                       CoursesService + repository, CourseNamesService
│       ├── course-modules/               CourseModulesService + repository
│       ├── lectures/                     LecturesService + repository
│       ├── files/                        CourseFilesService, and the queries of course files
│       ├── publishing/                   PublishingService + repository, and the lecture checks
│       └── catalogue/                    CatalogueService + repository: the public search and pages
├── purchases/
│   ├── purchases.module.ts               wiring
│   ├── prisma/
│   ├── controllers/  constants/  mappers/  dto/
│   └── modules/platform-fees/            PlatformFeesService + repository
├── utils/                                helpers of several features
├── events/                               outbox: OutboxService + repository, processor, saveEvents
├── ledger/                               ledger.facade is the only export; ledger.service holds the rules,
│                                         formance.adapter and the two formance-*.util files are the only
│                                         code that knows Formance
└── email/                                email.module, account-emails.service, URL envs, role names
```

`ledger/` is flat, as `storage/` is, and has no repository: Formance keeps its data. `apps/api/scripts/` holds commands
that run by hand, such as `ledger:create`, and is not part of the API build.

In `iam/`: `controllers → IamFacade → sub-services`. Sub-services never inject each other; the
facade owns every rule that crosses them (loading permissions, revoking sessions, sending the
account emails). Other features import `@Auth`, `@AccessResource`, `IamFacade`, `AcademiesFacade`
and `ResourceAccessService` from `../iam`, never a sub-service. See [`technical-design/02-auth.md`](./technical-design/02-auth.md).

### Layering

```
controller  →  service  →  repository  →  Prisma
                       →  adapter     →  external API / SDK
```

The names are load-bearing:

- **`*.repository.ts`** talks to Prisma and never imports an external SDK.
- **`*.adapter.ts`** wraps one external system and never imports Prisma. "Adapter" rather than
  "client" or "provider": `provider` already means something specific in Nest DI, and `client`
  collides with SDK class names.
- **`*.service.ts`** is the only class that knows both exist. It owns orchestration, id and key
  generation, and cross-store consistency — the compensating delete when a write fails halfway is
  service work, by definition.
- **`*.processor.ts`** is a BullMQ `WorkerHost` that schedules its own repeatable job in
  `onModuleInit` via `upsertJobScheduler`, which is idempotent across restarts and replicas. Not
  `queue.add(..., { repeat })`: that keys the schedule by a hash of its options, so editing a cron
  pattern registers a second schedule beside the old one instead of replacing it.

### DTOs

Under `dto/`, split by direction, **one file per endpoint**, always suffixed `.dto.ts`. The directory
carries the direction, so the filename does not — name each file after the endpoint it serves, and a
lumped `<feature>.response.ts` never accumulates.

Response classes are DTOs too: decorated transport shapes, same as request bodies. A response class
that extends another just imports it from its sibling file; Swagger resolves the inheritance across
files unchanged.

Write a DTO **class** only when something needs runtime validation or documentation. If the shape is
compile-time only, it is a type in `*.types.ts`. A request with nothing to validate gets no DTO at
all.

### Where Swagger lives

In the app, except `@repo/backend/pagination`. `@ApiProperty` appears nowhere else in
`packages/backend` — OpenAPI is a transport concern, and putting it there would drag
`@nestjs/swagger` into shared providers. The pagination DTOs are the same in every app, so they live
there once.

When a package exposes a plain type and the app needs a documented schema, the app declares a
response class that `implements` the package type. The compiler then catches drift between the
documented shape and the real one, which is the whole point of the arrangement.

Arrays need explicit brackets — `@ApiOkResponse({ type: [Thing] })` — or the docs claim a single
object. The UI is served at `/docs`, wired in `apps/<app>/src/main.ts`.

## `packages/backend` (`@repo/backend`)

Providers shared across backend apps, plus the shared pagination DTOs:

```
packages/backend/src/
├── app-token/   tokens one app signs to call another.  @repo/backend/app-token
├── auth/        access token check and session read.  @repo/backend/auth
├── email/       email sending provider.  @repo/backend/email
├── errors/      ErrorCode, AppException, AppExceptionFilter.  @repo/backend/errors
├── pagination/  PaginationQueryDto, PaginationMetadataDto, ListResponseDto,
│                Paginated<T>.  @repo/backend/pagination
├── prisma/      createPgAdapter, for the Prisma client of a module.  @repo/backend/prisma
├── multipart/   shared upload limits.  @repo/backend/multipart
├── redis/       RedisService — the one Redis connection. @repo/backend/redis
├── throttling/  CallerThrottlerGuard, the base of per-caller limits.  @repo/backend/throttling
├── transforms/  DTO value transforms.  @repo/backend/transforms
├── uploads-contract/  types the upload service and its callers share.
└── validation/  the validation pipe with the error contract.  @repo/backend/validation
```

**Providers only — no `@Module`, no `@Controller`.** Modules declare `imports`/`providers`/`exports`,
which are app-level wiring decisions (which queues run, which controllers mount, whether this app
runs the worker), so each app declares its own.

`redis` is the one deliberate exception: a single connection must be shared process-wide, so it ships a
`@Global()` module that `AppModule` imports once. That is what lets the API's `SessionRepository` reach Redis with
no module edge to wire. A `nestjs-module.md` beside it records the call.

`index.ts` exports repositories and adapters too, for wiring and tests — but a module's `exports`
array should list only the service. Other features inject the service, not its internals.

**Stay framework-agnostic at the boundary.** No `Express.Multer.File`, no `Request` in a public
signature; define a structural type instead. See [`packages/backend/README.md`](../../packages/backend/README.md).

### Which side does a new service go on?

Used by more than one app → `packages/backend/src/<name>/`. Used by exactly one → keep it in that
app, e.g. `apps/api/src/iam/`.

When unsure, start app-local. Promoting later is a file move; demoting is a dependency cleanup across
every consumer.

## Databases

Every module that has tables owns its schema, its migrations and its client. Nothing joins two of them.

```
apps/api/src/<module>/prisma/          iam, courses, purchases
├── schema/                            *.prisma, one file per domain, and the outbox of the module
├── migrations/
├── generated/                         the client; git-ignored
├── prisma.config.ts                   for the Prisma CLI
├── <module>-prisma.constants.ts       reads <MODULE>_DATABASE_URL
├── <module>-prisma.service.ts         the client, for the repositories of this module only
└── <module>-prisma.module.ts          @Global(); registers the outbox with the events module
apps/uploads/prisma/                   the same for the upload service, with src/database/
seed/                                  index.ts, clients.ts, and a folder per module or app that owns the tables
```

In development the URLs point to one database with a Postgres schema each (`?schema=iam`). Older drafts of tables
nobody built are in [`technical-design/schema-drafts/`](./technical-design/schema-drafts); nothing imports them.

Field names are **snake_case in the generated client too** (`mime_type`, `created_at`); only tables
are remapped, via `@@map`.

A repository injects the service of its own module, such as `IamPrismaService`, and uses `this.prisma.client`. ESLint
fails an import of another module's `prisma/`, except `generated/enums`.

Soft delete is a nullable `deleted_at`. Read paths filter `deleted_at: null`, and a soft-deleted row
reads as **not found**. Guard re-deletes with `deleted_at: null` in the `where`, so the original
timestamp is never overwritten.

After a schema change: `pnpm --filter api run db:migrate <module> --name <name>`, then
`pnpm dlx turbo run db:generate`.

## Tests

Specs live in a `test/` tree that **mirrors `src/`**, never beside the code, so `src/` stays readable
when a feature has as many spec files as source files:

```
packages/backend/
├── src/storage/storage.service.ts
└── test/storage/storage.service.spec.ts
```

Jest's `rootDir` is the package root and `testRegex` matches `*.spec.ts` **anywhere** — so a spec
accidentally left under `src/` runs and fails loudly rather than being silently skipped. Coverage is
collected from `src/` only.

Every service gets unit tests, and they mock everything external: no real database, no real Redis, no
real third-party API. Integration tests go in `apps/api/test/integration/` with their own Jest config,
and are for the cases where the value is in the wiring rather than the logic (`apps/uploads/test/integration/` too) — a multi-step flow
across stores, or a compensating-delete path.

---

# Frontend

## Apps are routers

`apps/client` and `apps/admin` contain almost no code. A route file re-exports a page:

```tsx
// apps/admin/src/app/(dashboard)/users/page.tsx
export { default } from "@repo/frontend-features/pages/admin/users";
```

```
apps/admin/src/app/
├── layout.tsx                 root: fonts, theme, globals.css
├── globals.css
├── api/auth/                  route handlers: login, moderators/login, refresh, logout,
│                              reset-password, change-password
│   └── <name>/route.ts        → api/route-handlers/auth/<name> (re-export)
├── (auth)/
│   ├── layout.tsx             guest-only guard + AuthLayout
│   └── login/page.tsx         → pages/admin/login
├── (password)/
│   ├── layout.tsx             AuthLayout with no guard: these pages also open while signed in
│   ├── forgot-password/page.tsx  → pages/auth/forgot-password
│   ├── reset-password/page.tsx   → pages/auth/reset-password
│   └── confirm-email/page.tsx    → pages/auth/confirm-email
└── (dashboard)/
    ├── layout.tsx             AuthGuard + EmailConfirmationGate + DashboardLayout
    ├── page.tsx               → pages/admin/home
    ├── users/page.tsx         → pages/admin/users (also users/new and users/[id])
    ├── groups/page.tsx        → pages/admin/groups (also groups/[id])
    ├── academies/page.tsx     → pages/admin/academies
    ├── academies/[id]/page.tsx  → pages/admin/academy-details
    ├── courses/page.tsx       → pages/admin/courses
    ├── courses/[id]/page.tsx  → pages/admin/course-details
    ├── purchases/page.tsx     → pages/admin/purchases
    └── refunds/page.tsx       → pages/admin/refunds
```

`apps/client` has the same shape: `api/auth/{login,refresh,logout,reset-password,change-password}`,
an `(auth)` group with no guard that also holds the two password pages, `confirm-email` and `invitation`, and a `(main)` group
whose layout is `MainLayout`: `AppHeader`, `AppFooter`, and for a signed-in user `EmailConfirmationGate` and the alert. Home sits
directly in it and is open to guests. Pages that need a login (`profile`, `academies/new`, `academies/[id]`, `teaching`, `teaching/new`, `teaching/[id]`,
`my-courses`, `purchases` and `purchases/[id]/checkout`) sit in `(main)/(protected)`, whose layout adds `AuthGuard`. (Paths above omit the `[locale]` segment.)

Only what genuinely cannot leave the app stays in it: `middleware.ts`, route handlers,
`not-found.tsx`, `globals.css`, the root layout, and route-group layouts that guard access. Route
handlers stay too, but only as a one-line `route.ts` re-exporting the handler from
`@repo/frontend-features/api/route-handlers/...`. Because
of this, `apps/admin` mounts the same pages `apps/client` could, and a page can move between URLs
without its code moving.

## `@repo/frontend` vs `@repo/frontend-features`

The test is: **would a second app reuse this unchanged?** A `Button`, yes. The login page, no.

```
packages/frontend/common/src/           @repo/frontend
├── ui/                  re-exports HeroUI + custom components (select — shadows HeroUI's, status-badge, toaster) and React Aria's tree → @repo/frontend/ui
├── components/          composite components (form/, logo, container, query-provider)
├── theme/app-theme/     theme provider + toaster (HeroUI)
├── fonts/
├── styles/theme.css     design tokens — and the @source roots (see below)
└── utils/
    ├── index.tsx        cn()
    ├── api-client/      browser-only static ApiClient (`{ guest: true }` per call) → @repo/frontend/utils/api-client
    ├── auth-store/      zustand `useAuthStore`, the in-memory access token → @repo/frontend/utils/auth-store
    ├── leave-guard/     lets a page with unsaved changes hold navigation → @repo/frontend/utils/leave-guard
    └── cookies/         "use server" cookie accessors  → @repo/frontend/utils/cookies
```

`src/utils` is the non-React half — no JSX. It sits under `utils/` rather than in a separate package
because splitting it out bought nothing but a second manifest, tsconfig, and `transpilePackages`
entry.

```
packages/frontend/features/src/         @repo/frontend-features
├── pages/<area>/<page>/  the page triad — see below (`profile` belongs to no area: `pages/profile/`)
├── layout/<name>/        auth-layout, main-layout, app-header, app-footer, dashboard-layout, auth-provider, auth-guard, email-confirmation-gate
├── components/<name>/    shared across pages (page-wrapper, auth-card, account-menu, table-search, academy-tabs, edit-dialog, form-drawer, ...)
├── api/actions/<area>/   plain browser functions over ApiClient, one file per function (login-action.ts)
├── api/actions/utils/    steps that several actions share (register-and-login)
├── api/hooks/<area>/     react-query hook per action, one file per hook (login-hook.ts); private — no export key
├── api/query-keys.ts     every query key
├── api/route-handlers/   auth/ (login, moderator-login, refresh, logout, reset-password, change-password) + utils/ (session, api-fetch, forwarded-headers)
├── types/
│   ├── action.ts         ActionResult / DataResult
│   └── api/              wire shapes mirroring the API's DTOs
├── configs/endpoints.ts  every API URL, and the only place the base URL is interpolated
├── utils/                can-write-courses, file-size, price, localize-error, action-error, decode-jwt-payload, decode-reset-token, email-confirmation, has-permission, has-session-cookie, is-same-email, list-query, profile-form, safe-redirect-path, to-form-data, with-query
└── hooks/                use-busy-uploads, use-is-mounted, use-submit-once, use-price-label, use-byline, use-guest-paths, use-owner-label, use-author-label, use-student-label, use-status-actions, use-upload-content-image, use-query-state, use-can, use-is-super-admin, use-debounced-value, use-gender-options, use-hydrated, use-send-reset-link, use-send-confirmation-email (internal — no barrel)
```

## The page triad

A page directory splits three ways so each part changes for one reason:

```
pages/admin/login/
├── index.tsx                          server component: translations and params
├── components/
│   └── moderator-login-form.tsx       "use client": markup and interaction
└── hooks/
    └── use-moderator-login-form.ts    schema, form instance, submit handler
```

- **`index.tsx`** stays a server component and holds what does not need hydration — headings, copy,
  translations, and (for a list page) the parsed `searchParams`, which it passes down as props. It
  never fetches: `ApiClient` is browser-only.
- **`components/`** reads state from a hook and renders it. It contains no schema and no API call, so
  wiring a form to a different action does not touch it.
- **`hooks/`** owns the form schema, the `useForm` instance and the submit handler.

A page uses only the parts it needs. A form page has no data hook; a list page's client components
call `useApi` directly with the URL params the server page handed down.

Only `index.tsx` is reachable from outside the package; `components/` and `hooks/` are private by
virtue of the export pattern.

## Actions, types, and list state

Actions are plain browser functions (no `"use server"`) grouped by **API area** (`api/actions/auth/`,
`users/`, `groups/`), one `<purpose>-action.ts` file per function, not by page, because two pages often hit the same endpoint.
They call `@repo/frontend/utils/api-client` and return a discriminated result, so a caller branches
on `success` rather than catching. Actions never throw and never leak a status code to the UI.

Every action has a react-query hook in `api/hooks/<area>/<purpose>-hook.ts` (`login-action.ts` →
`login-hook.ts` → `useLogin`), except an action used from server code. Query hooks (`useQuery`) unwrap
the result and throw an `ActionError`; turn it into a code with `errorCode(error)` and then
`localizeError`. Mutation hooks (`useMutation`) resolve to the `{ success, error }` result unchanged and
invalidate the related keys from `api/query-keys.ts` on success. `QueryProvider`
(`@repo/frontend/components/query-provider`) is mounted in both apps' root layout.

**The session.** The access token lives in `useAuthStore` (memory only). The httpOnly cookies are set
and cleared only by the route handlers in `api/route-handlers/auth/` (mounted at `/api/auth/*`), which
proxy to the API and set each cookie's `maxAge` from `expires_in` / `refresh_expires_in`. On a 401
`ApiClient` makes one single-flight call to the same-origin refresh route and replays the request;
if refresh fails, or the replay is 401 again, the session ends and the page reloads. `layout/auth-provider`
(server) hydrates the store from the access cookie; `layout/auth-guard` (server) redirects to
`/login?redirect_to=<current path>` when neither cookie exists. `layout/email-confirmation-gate` refreshes the token once when the user is
confirmed but the token says otherwise. The API allows the browser origins through `CORS_ORIGINS`.

Success copy belongs to the action, not to the API response. The auth endpoints return no `message`
field, and passing the api-client's fallback straight through once put the literal string `"success"`
in a toast.

`types/api/` mirrors the API's wire shapes by hand — dates are ISO strings there, not `Date`. They
are hand-written rather than generated from the OpenAPI schema for now; if that becomes a drift
problem, the generator is the fix, not looser types.

**List state lives in the URL.** Page, search and filters are read from `searchParams` by the server
`index.tsx`, which passes them to client components; those fetch through the `api/hooks/` query hooks
and refetch when the params change (the params are part of the query key). It also makes a filtered list shareable and survivable across a
refresh. The signed-in user comes from `useGetCurrentUser`. The
`useQueryState` hook centralises the URL writes, and resets `page` whenever a filter changes — page 4
of an unfiltered list is rarely a valid page of the filtered one.

---

# Tailwind: the one failure with no diagnostic

**Tailwind does not scan `node_modules`, and both frontend packages reach an app through a workspace
symlink.** Without an `@source` directive naming them, every class used _only_ inside a package
produces no CSS.

There is no error. No warning. The build succeeds, `check-types` and `lint` pass, and the page renders
with the classes present in the HTML and absent from the stylesheet. It looks like a layout bug, not
a build bug.

It has already cost this repo once. After the pages moved into `@repo/frontend-features`, about 10 KB
of CSS silently stopped being emitted for **both** apps — measured as 51,470 bytes without the
directive against 61,948 with it. It was caught only because a layout test measured a sidebar at
640px instead of 250px.

## Where the fix lives

In [`packages/frontend/common/src/styles/theme.css`](../../packages/frontend/common/src/styles/theme.css),
not in any app:

```css
@source "../";
@source "../../../features/src";
```

Every app already imports that file for the design tokens, so every app — including one added
tomorrow — gets the scan roots for free. An app's `globals.css` is therefore three imports and should
stay that way:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@repo/frontend/styles/theme.css";
```

Paths in `@source` resolve relative to **the file containing them**, which is why they look like they
point upward out of the package.

## How to verify it

Because the failure is invisible, check the artefact rather than the page. Pick a class used only
inside a package, build, and grep the emitted CSS:

```sh
# 1. Confirm the class really is package-only.
grep -rl "aspect-5/4" packages/frontend/common/src    # expect: no match
grep -rl "aspect-5/4" packages/frontend/features/src  # expect: a match

# 2. Clean production build.
rm -rf apps/admin/.next && pnpm --filter admin build

# 3. The rule must be in the output.
grep -c "aspect-ratio:5/4" $(find apps/admin/.next/static -name "*.css")   # expect: 1, not 0
```

Do this after anything that moves code between packages, adds a frontend package, or creates a new
app. Comparing total CSS size before and after is a useful smoke signal too — a sudden ~10 KB drop is
the symptom.

## Related sharp edges

HeroUI is imported only inside `packages/frontend/common` — everything else imports from
`@repo/frontend/ui`; ESLint enforces it. See [`packages/frontend/common/README.md`](../../packages/frontend/common/README.md)
for the custom components and the HeroUI API differences (`onPress`, compound parts).

---

# Where does X go?

| You are adding                   | It goes in                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An HTTP endpoint                 | `apps/api/src/<feature>/<feature>.controller.ts`; with several resources: `<feature>/controllers/`                                                        |
| Business logic used by one app   | `apps/api/src/<feature>/<feature>.service.ts`; with several resources: `<feature>/modules/<resource>/`                                                    |
| Business logic used by two apps  | `packages/backend/src/<name>/` (+ `index.ts`)                                                                                                             |
| A Prisma query                   | `<feature>.repository.ts` — never in a service or controller                                                                                              |
| A third-party SDK call           | `<feature>.adapter.ts` — never alongside Prisma                                                                                                           |
| A validated request body         | `apps/api/src/<feature>/dto/request/<endpoint>.dto.ts`                                                                                                    |
| A documented response            | `apps/api/src/<feature>/dto/response/<endpoint>.dto.ts`                                                                                                   |
| A compile-time-only shape        | `<feature>.types.ts`                                                                                                                                      |
| Access to a new resource         | `<module>/access/`: a type, a policy, and a resolver that registers with `ResourceAccessService`                                                          |
| A database model                 | `apps/api/src/<module>/prisma/schema/<domain>.prisma`                                                                                                     |
| Demo data                        | `seed/<module>/<name>.seed.ts`, called in `seed/index.ts`                                                                                                 |
| A scheduled job                  | `<feature>.processor.ts`, scheduled in `onModuleInit`                                                                                                     |
| A page                           | `packages/frontend/features/src/pages/<area>/<page>/`                                                                                                     |
| A route for that page            | `apps/<app>/src/app/.../page.tsx`, one re-export line                                                                                                     |
| An API call from a page          | `packages/frontend/features/src/api/actions/<area>/<purpose>-action.ts` (browser function), wrapped by `api/hooks/<area>/<purpose>-hook.ts` (react-query) |
| A cookie-setting endpoint        | `packages/frontend/features/src/api/route-handlers/<area>/<name>.ts` + a re-export `route.ts` per app                                                     |
| An API wire type                 | `packages/frontend/features/src/types/api/<area>.ts`                                                                                                      |
| An API URL                       | `packages/frontend/features/src/configs/endpoints.ts`                                                                                                     |
| A UI primitive HeroUI lacks      | `packages/frontend/common/src/ui/` + a line in `ui/index.ts`                                                                                              |
| A reusable component             | `packages/frontend/common/src/components/<name>/index.tsx`                                                                                                |
| A component used by pages only   | `packages/frontend/features/src/components/<name>/index.tsx`                                                                                              |
| A page shell                     | `packages/frontend/features/src/layout/<name>/index.tsx`                                                                                                  |
| An email template                | `packages/frontend/emails/src/templates/<name>.tsx` + both `locales/*.json`                                                                               |
| An env var (e.g. `CORS_ORIGINS`) | the app's `.env.example` **and** `globalEnv` in `turbo.json`                                                                                              |
| A unit test                      | `<package-or-app>/test/`, mirroring the path under `src/`                                                                                                 |
