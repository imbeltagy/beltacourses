# Services and modules

- **Implements:** no story, a technical decision for every feature
- **Status:** Accepted for modules, events and service calls. See [Open](#open).

## Direction

The API is one app made of modules that can be split later. A module becomes its own app only for a reason, such as
load or isolation. One is split: uploads (heavy traffic). Finance ([09](./09-finance-service.md)) is a set of modules
inside the API.

## Rules for a module

- It owns its tables. No other module reads or joins them.
- It stores plain ids of rows in other modules, without a foreign key or a Prisma relation.
- **To ask** another module something, it calls that module's one public facade, such as `IamFacade`.
- **To react** to another module, it handles an event. The sender does not know who listens.

The cost: the database does not guard links between modules, and a list that filters on another module's data takes
two steps.

Another module may import only the enums of a schema (`<module>/prisma/generated/enums`). ESLint fails the rest,
except in the health check, which only pings each database.

`iam` holds users, groups and academies: an academy is its members, and they share relations.

## Events

An event is saved in the same transaction as the change it reports, so a crash cannot lose it.

- Each module has its own `outbox_events`, because one transaction cannot span two databases: `name`, `payload`, `created_at`, `processed_at?`.
- After the commit, a BullMQ job delivers it to its handlers. A repeatable job picks up what was missed.
- A failed handler is retried. **A handler must accept the same event twice, and events in any order.**
- An event is a fact in the past, `purchase.completed`, and carries ids, not whole rows.

Built in `apps/api/src/events`: the Prisma module of each module registers its outbox with
`OutboxService.addSource()`, and one job delivers all of them. A module saves with `saveEvents(tx, events)` inside its transaction, calls
`OutboxService.deliver()` after the commit, and subscribes with `OutboxService.on(name, handler)` in a constructor.
The job retries 4 times, and the sweep runs every minute. Processed rows are kept. The events are `files.linked`
and `files.released`, both `{ file_ids }`, sent by courses and handled by storage; `user.deleted` (`{ user_id }`), sent by
iam; and `purchase.completed` and `purchase.refunded` (ids of the purchase, user and course), sent by purchases. Courses
handles the last three. A sender whose caller must see the effect at once awaits `OutboxService.deliverNow()`.

## Datasources

Each module of the API with tables is a datasource: `iam`, `courses` and `purchases` have their own Prisma schema,
migrations, client and URL (`IAM_DATABASE_URL`, `COURSES_DATABASE_URL`, `PURCHASES_DATABASE_URL`). The files are in
`apps/api/src/<module>/prisma/`, so a module that becomes its own app takes them along. The upload service is already
its own app ([05](./05-file-upload.md)), and the browser sends videos past it, straight to S3
([06](./06-video-upload-and-fetching.md)).

In development all four URLs point to one database with a Postgres schema each, so a query across two of them fails
there too. In production they may be separate databases: no lock, key or transaction spans two of them.

A new module with tables starts with its own datasource, with its own `outbox_events` if it sends events. A module
without tables, such as the ledger, has none. A module gets its own app only when it needs one.

Each module has one first migration, made when the shared schema was split. It moves no rows from the old `public`
schema.

The root `seed/` is the one place that opens every database. It is a tool, not a part of any app.

## Calls between services

- A caller signs a short JWT (`@repo/backend/app-token`): `iss` (caller), `aud` (receiver), `exp` in a minute,
  header `typ` `app+jwt`.
- One secret per pair of apps: `UPLOADS_APP_TOKEN_SECRET` for the API and the upload service, both ways.
- The receiver allows the two clocks to differ by 10 seconds.
- The receiver checks it with an app guard, apart from the user guard. A user token is refused there, and an app
  token on a user route.
- When a call is made for a user, the API has checked the user first. The app token proves who calls, never who
  the user is.
- Every write can be repeated: a forwarded upload is keyed by the id the caller gives the file, a claim by the
  user and the purpose, a link and a release by the time it happened.
- What another service must refuse at once, such as a file already used, is a call before the save, undone when
  the save fails. What only has to arrive is an event.
- Every call has a time limit.

## Open

- Whether each module has an `InternalApi` (only app tokens) and an `ExternalApi` (users and apps), both implemented
  by its facade.
- Central access control, see [10](./10-resource-access.md).
- Key pairs instead of one secret per pair of apps.
