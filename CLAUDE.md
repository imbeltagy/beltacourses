# CLAUDE.md

Conventions for this repo. Read this before adding a feature.

This file is the rulebook — what to do, in imperative form. The map lives in
[`docs/file-structure.md`](./docs/file-structure.md): the full tree for
both halves of the repo, a "where does X go?" table, and the Tailwind `@source` trap that fails
silently. Keep the two in step; do not redraw the tree here.

## Agent behaviour

- Before you change a feature, read its user story and design doc.
- Before you add or change a Figma screen, read [`FIGMA_RULES.md`](./FIGMA_RULES.md).
- Push only when asked.
- Do not add a dependency without asking.
- Before you call a task done, `lint`, `check-types` and `test` must pass.

## Code quality

- Check a condition before the database write (for example, that an email is free) and throw your own
  `AppException`. Do not rely on the database error.

### YAGNI

- Build only what the current task needs. No unused parameters, options or hooks for later.
- Add an abstraction only when a current need requires it. Delete dead code.

### Uncle Bob (Clean Code and SOLID)

Where these pull against YAGNI, YAGNI wins: do not add an interface or layer only to satisfy a
principle.

- Names say what a thing is or does.
- A function is small, does one thing, and stays at one level of abstraction.
- Prefer few parameters. Pass an object when values travel together. Avoid boolean flag parameters.
- A function either changes state or returns data, not both, unless the caller needs the result of
  the change.
- Do not repeat logic.
- Single responsibility: a class or module has one reason to change.
- Open/closed: extend behaviour without editing unrelated callers.
- Liskov substitution: an implementation must work wherever its base type is expected.
- Interface segregation: do not make a caller depend on members it does not use.
- Dependency inversion: business logic does not depend on SDK or database details. The layering
  above (service, repository, adapter) is how this repo does it.
- Leave the code you touch cleaner than you found it, within the scope of the task.

## Code review

Applies to `/code-review`.

- Standards: this file.
- Spec: `docs/roadmap.md`, `docs/user-stories/` and `docs/technical-design/`. This repo has no issue
  tracker.
- A broken rule must be fixed. A code smell is only a suggestion.
- Do not report what ESLint or Prettier already catches.

## Comments

- Do not write a comment unless the code alone does not make the logic or its purpose clear.
- Business rules and their reasons belong in the user stories (`docs/user-stories/`) and the ADRs
  (`docs/technical-design/`), not in commit messages or comments.

## Next.js

This Next.js version has breaking changes: APIs, conventions and file structure may differ from what
you know. Before writing frontend code, read the relevant guide in `node_modules/next/dist/docs/`,
resolved from the app's directory (`apps/client` or `apps/admin`). Heed deprecation notices.

## Repo shape

pnpm + Turborepo. Workspaces are `apps/*`, `packages/*`, `packages/frontend/*` and `seed`.

| Path                                                   | Package                   | Role                                                      |
| ------------------------------------------------------ | ------------------------- | --------------------------------------------------------- |
| `apps/api`                                             | `api`                     | NestJS 11 HTTP app.                                       |
| `apps/client`                                          | `client`                  | Next.js 16 public frontend. **Routing only** — see below. |
| `apps/admin`                                           | `admin`                   | Next.js 16 staff control panel. **Routing only.**         |
| `apps/files`                                           | `files`                   | Express server, `GET /assets/**` only. Standalone.        |
| `packages/backend`                                     | `@repo/backend`           | NestJS **providers** shared across apps.                  |
| `packages/frontend/common`                             | `@repo/frontend`          | Design system + non-React utils (api-client, cookies).    |
| `packages/frontend/features`                           | `@repo/frontend-features` | Pages, actions, API types, page layouts.                  |
| `packages/frontend/emails`                             | `@repo/frontend-emails`   | Localized HTML emails, generated at build time.           |
| `packages/eslint-config`, `packages/typescript-config` | —                         | Shared tooling.                                           |
| `seed`                                                 | `@repo/seed`              | Seeds the databases of every app.                         |

Packages are consumed as **raw TypeScript source**, not compiled output. There is no build step
inside `packages/backend` — apps bundle it. Frontend packages are listed in the consuming app's
`transpilePackages`.

## Where does frontend code go?

`apps/client` is a router. A route file re-exports a page and nothing else:

```tsx
export { default } from "@repo/frontend-features/pages/auth/login";
```

Only what cannot leave the app stays in it — `middleware.ts`, route handlers, `not-found.tsx`,
`globals.css`, the root layout, and route-group layouts that guard access. Route handlers stay as a
one-line `route.ts` re-exporting the handler from `@repo/frontend-features/api/route-handlers/...`.
All UI comes from `@repo/frontend/ui` (HeroUI plus a few custom components; its `Select` is the custom
generic one, not HeroUI's). Never import `@heroui/*`
outside `packages/frontend/common` — ESLint fails it. Handlers are `onPress`, not `onClick`.
Pages, actions, API types and page shells go in `@repo/frontend-features`; anything a second app would reuse
unchanged goes in `@repo/frontend`. Each package's README documents its own layout and export
pattern.

A page directory splits three ways, so each part changes for one reason: `index.tsx` is a server
component holding the static half (translations, params), `components/` is the `"use client"` markup,
and `hooks/` owns the schema, form instance and submit handler — the schema and the form setup each in their own file, apart from the submit hook. `ApiClient` is browser-only, so a
server component never fetches: client components load data with the react-query hooks in `src/api/hooks/<resource>/` (one `<purpose>-hook.ts` per action, except actions used from server code), which wrap the actions in `src/api/actions/`. Queries unwrap the result and throw an `ActionError`; mutations resolve to the `{ success, error }` result, so callers still use `localizeError`. Query keys live in `src/api/query-keys.ts`. List state
(page, search, filters) lives in the URL; the server page parses it and passes it down. Only route
handlers set or clear the httpOnly auth cookies.

Tables offer page sizes of 5, 10, 25 and 50, and no list request exceeds 100. Feature constants live
outside component files.

**Tailwind does not scan `node_modules`.** `@repo/frontend/styles/theme.css` declares the `@source`
roots for both frontend packages, and every app imports it from `globals.css`. Drop that import and
classes used only inside a package silently produce no CSS.

## Where does a new service go?

This is the first decision for any backend feature.

**Used by more than one app** → `packages/backend/src/<name>/`, imported as `@repo/backend/<name>`.
Example: the email service.

**Used by exactly one app** → keep it inside that app, e.g. `apps/api/src/iam/modules/user/`. Do not put it in
`packages/backend` "in case someone needs it later." Move it when a second app actually needs it.

When unsure, start app-local. Promoting later is a file move; demoting is a dependency cleanup across
every consumer.

## Modules

Rules and reasons: [`docs/technical-design/12-services-and-modules.md`](./docs/technical-design/12-services-and-modules.md).

- A module never reads or joins another module's tables. It stores plain ids, without a Prisma relation.
- To ask another module, inject its facade. To react to it, handle an event from the outbox.
- A handler must accept the same event twice.
- A module saves its events in its own outbox, with `saveEvents(tx, events)`.
- A module that owns a resource registers how to load it with `ResourceAccessService.register`.

## Rules for services in `packages/backend`

1. **`index.ts` is mandatory.** `packages/backend/package.json` has
   `"exports": { "./*": "./src/*/index.ts" }`, so a directory only becomes importable as
   `@repo/backend/<name>` once it has an `index.ts`. Never edit the `exports` field to add a service —
   the wildcard already covers it.

2. **Providers only — no `@Module`, no `@Controller`.** Modules declare `imports`/`providers`/
   `exports`, which are app-level wiring decisions (which queues, which controllers, whether this app
   runs the worker). Each app declares its own module.

3. **Export the service, not its internals.** Repositories and adapters are exported from `index.ts`
   for wiring and tests, but the module's `exports` array lists only the service. Other features
   inject the service.

4. **Stay framework-agnostic at the boundary.** Do not accept `Express.Multer.File`, `Request`, or
   other app-framework types in a package's public API — define a structural type instead.

## Layering

```
controller (app)  →  service  →  repository  →  Prisma
                             →  adapter     →  external API / SDK
```

- **`*.repository.ts`** — talks to Prisma and nothing else. Never imports an external SDK.
- **`*.adapter.ts`** — wraps one external system (S3, Stripe, an email provider). Never imports
  Prisma. "Adapter" over "client" or "provider": `provider` already means something specific in Nest
  DI, and `client` collides with SDK class names.
- **`*.service.ts`** — the only class that knows both sides exist. Owns orchestration, id/key
  generation, and cross-store consistency (compensating deletes when a write fails halfway).
- **`*.processor.ts`** — a BullMQ `WorkerHost`. Schedules its own repeatable job in `onModuleInit`
  via `upsertJobScheduler` (idempotent across restarts and replicas).
- **`*.constants.ts`** — env constants and queue/cron names.
- **`*.types.ts` / `*.dto.ts`** — types when the shape is only compile-time; DTO classes only when
  runtime validation is actually needed (a JSON body). No DTO for a request with nothing to validate.
  A DTO carrying `class-validator` or `@ApiProperty` decorators is HTTP-shaped, so it lives in the
  **app** alongside the controller; the package method takes plain values. The one exception is
  `@repo/backend/pagination` (see the Swagger section).
- **Service return types** — a Prisma model returned as is uses the Prisma type (`User`). A query
  with `include`/`select` gets an alias in `<feature>.types.ts` built from Prisma
  (`Prisma.UserGetPayload<{ include: typeof USER_INCLUDE }>`). Only a shape the service builds from
  scratch gets a hand-written type. No `PublicUser`-style projections: hiding fields is the
  response DTO's job.

Inside an app feature, HTTP-shaped classes go under `dto/`, split by direction, **one file per
endpoint** and always suffixed `.dto.ts`:

```
apps/<app>/src/<feature>/
├── <feature>.controller.ts
├── <feature>.module.ts
└── dto/
    ├── request/   # validated request bodies — class-validator + @ApiProperty
    │   └── soft-delete-files.dto.ts      -> SoftDeleteFilesDto
    └── response/  # documented response schemas — @ApiProperty + @Expose
        ├── uploaded-file.dto.ts          -> UploadedFileResponseDto   (POST /storage)
        ├── file-metadata.dto.ts          -> FileMetadataResponseDto   (GET /storage/:id)
        └── soft-delete-files.dto.ts      -> SoftDeleteFilesResponseDto (DELETE /storage/soft)
```

A feature with one resource stays flat, as above. A feature that holds several resources, such as
`iam/` or `courses/`, groups its files by kind instead:

```
apps/<app>/src/<feature>/
├── <feature>.module.ts   # controllers, and imports of the nested modules
├── controllers/  dto/  mappers/
├── constants/  types/  utils/
├── guards/  decorators/  # only when the feature has them
├── prisma/               # only when the feature has tables, see Database
└── modules/<resource>/   # <resource>.module.ts, services and repositories
```

- Only `<feature>.module.ts` sits at the feature root, plus a `<feature>.facade.ts` if there is one.
  `iam/` has a second pair for academies.
- A nested module provides its services and repositories, and exports only the services.
- Add a facade only when a rule spans several services, as `IamFacade` does. Otherwise controllers
  inject the services.
- Create a folder only when it has a file to hold.

Response classes are DTOs too — they are decorated transport shapes, same as request bodies, so both
sit under `dto/` and both use the `.dto.ts` suffix; the directory carries the direction, not the
filename. Name each file after the endpoint it serves rather than the feature, so one lumped
`<feature>.response.ts` never accumulates. A response class that extends another simply imports it
from its sibling file — Swagger resolves the inheritance across files unchanged. Nothing else in the
app may `@ApiProperty` a type; see the Swagger section. Every DTO class name ends in `Dto`.

Controllers never build a response themselves: each resource has a `<feature>.mapper.ts` holding a
class of static methods (`UserMapper`, `GroupMapper`). `toDto(row)` maps one row, `toListDto(page)`
maps a `Paginated<Row>`, and `toEntity(dto)` is added only when a caller needs the reverse — never
speculatively. Mappers use `plainToInstance(XResponseDto, row, { excludeExtraneousValues: true })`,
so only `@Expose()`d fields survive: every response field carries `@Expose()`, nested objects also
need `@Type(() => NestedDto)`, and derived fields use `@Transform(({ obj }) => ...)`. Mapper specs
live in `test/<feature>/`, mirroring the mapper's path in `src/`.

A list response `implements ListResponseDto<ItemDto>` from `@repo/backend/pagination`: `data` is the
item DTO array and `meta` is `PaginationMetadataDto`, both redeclared with `@ApiProperty`, `@Expose`
and `@Type`. The service returns `Paginated<Row>` (`{ data, meta }`), and list query DTOs extend
`PaginationQueryDto`.

Repeatable jobs use `queue.upsertJobScheduler(id, { pattern }, { name })` in `onModuleInit`, not
`queue.add(..., { repeat })`. The legacy form keys the schedule by a hash of its options, so changing
a cron pattern registers a second schedule next to the old one instead of replacing it.

## API documentation (Swagger)

- Every controller is documented: `@ApiTags` on the class, `@ApiOperation` plus a response decorator
  on each route, `@ApiParam` for path params, and `@ApiNotFoundResponse` (etc.) for the error paths a
  caller must handle.
- **Swagger stays in the app.** Never put `@ApiProperty` on a type in `packages/backend` — OpenAPI is
  a transport concern, and doing so drags `@nestjs/swagger` into shared providers. The exception is
  `@repo/backend/pagination`: the pagination query, metadata and list DTOs are identical in every
  app, so they live there once.
- When a package exposes a plain type and the app needs a documented schema, declare a response class
  in the app that `implements` the package type. The compiler then catches drift between the
  documented shape and the real one.
- Arrays need explicit brackets: `@ApiOkResponse({ type: [Thing] })`, or the docs claim a single
  object.
- The UI is served at `/docs`, wired in `apps/<app>/src/main.ts`.

## Errors

Every non-2xx API response is `{ code, error, message? }`: `code` is the HTTP status, `error` a member
of the `ErrorCode` enum (`@repo/backend/errors`), `message` optional English for logs.

- **Throw `AppException(ErrorCode.X)`**, never a Nest `*Exception`. The status for each code lives
  once, in `ERROR_STATUS`. `AppExceptionFilter` (registered as `APP_FILTER`) maps anything else —
  unknown routes, validation, bugs — to a generic code, so the contract holds for every error.
- **The backend never localizes.** Adding a code means: the enum + `ERROR_STATUS`, the mirror list in
  `packages/frontend/features/src/types/api/errors.ts`, and a message under `errors.api` in both
  `en.json` and `ar.json` (`localizeError` is type-checked against them).
- **Actions return `{ success: false, error }`** and never text. The caller (a hook or client
  component) turns it into a string with `localizeError(t, result.error, "<fallback>")`. An unknown code
  falls back to a per-request message under `errors.fallback` — add one for each new action.
- **The api-client validates the contract** and reports every failure to `ErrorNotifier`
  (`@repo/frontend/utils/error-notifier`, secrets redacted). A non-2xx body that breaks the shape
  becomes `INVALID_ERROR_RESPONSE`.

## Environment variables

- Read them in a `<feature>.constants.ts`, exported as `string | undefined`. That file must **never
  throw on import** — a package that explodes at import time breaks every test that touches it.
- Validate in the consuming class's **constructor**, throwing one error that names _all_ missing
  variables. This fails app boot loudly instead of failing on the first request.
- Constants are evaluated at import time, so `import 'dotenv/config'` must be the **first** import in
  `apps/<app>/src/main.ts`, before anything that reads `process.env`.
- Add every new variable to `globalEnv` in the root `turbo.json`, and to the app's `.env.example`.

## Database

- Each module of the API that has tables owns `apps/api/src/<module>/prisma/`: `schema/` (one file per
  domain), `migrations/`, `prisma.config.ts` and its Prisma service. The upload service has
  `apps/uploads/prisma/`. There is no shared database package.
- Each has its own URL (`IAM_DATABASE_URL`). In development they are schemas of one database, set with
  `?schema=`.
- Field names are **snake_case in the Prisma client too** (`mime_type`, `created_at`) — only tables
  are remapped via `@@map`.
- Inject the module's own service, such as `IamPrismaService`; the handle is `this.prisma.client`. Never
  import another module's `prisma/`, except `generated/enums`. ESLint fails it. Only the health check
  may, to ping each database.
- A raw query names no schema: `createPgAdapter` (`@repo/backend/prisma`) sets the search path.
- Soft delete convention: a nullable `deleted_at`. Read paths filter `deleted_at: null`, and a
  soft-deleted row reads as **not found**. Guard re-deletes with `deleted_at: null` in the `where` so
  the original timestamp is never overwritten.
- After changing a schema: `pnpm --filter api run db:migrate <module> --name <name>` (upload service:
  `pnpm --filter uploads run db:migrate --name <name>`). Then `pnpm dlx turbo run db:generate`.
- Demo rows go in the root `seed/`, in the folder of the module that owns the table.

## Testing

- **Every service gets unit tests**, in the package or the app — no exceptions.
- Specs live in a `test/` tree that **mirrors `src/`**, not beside the code — `src/` stays readable
  when a feature has as many spec files as source files:

  ```
  packages/backend/
  ├── src/storage/storage.service.ts
  └── test/storage/storage.service.spec.ts
  ```

  Jest `rootDir` is the package root, and `testRegex` still matches `*.spec.ts` **anywhere** — a spec
  accidentally left under `src/` runs and fails loudly rather than being silently skipped. Coverage
  is collected from `src/` only.

- Unit tests mock everything external: no real database, no real Redis, no real third-party API.
- Add integration tests when the value is in the wiring rather than the logic — multi-step flows
  across stores, or a compensating-delete path. Keep them separate from unit tests.
- A new package needs a `"test": "jest"` script; Jest config already lives in its `package.json`.

## Commands

```sh
docker compose -f ./compose/dev.yml up -d   # Postgres :5432, Redis :6379
pnpm install
pnpm dlx turbo run dev
pnpm dlx turbo run lint check-types
pnpm --filter <package> test
```

## Docs

- `docs/roadmap.md` is the task board; `docs/user-stories/NNN-*.md` hold the business rules. Task and story
  ids are append-only.
- `docs/technical-design/` holds how a story is built. Finishing a task means flipping the roadmap
  status and updating the matching design doc's status.

## Commits

- Conventional Commits, scoped: `feat(api): ...`, `chore(deps): ...`, `chore(docs): ...`.
- Scopes: `api`, `client`, `admin`, `files`, `frontend`, `backend`, `db`, `docs`, `config`, `deps`.
- One logical change per commit. Keep a move or rename apart from a behaviour change.
- The subject says what changed. No vague subjects.
- One line only: no body, no footer, no `Co-Authored-By` line.
