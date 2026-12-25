# File upload service

- **Implements:** `005-file-upload`
- **Status:** Implemented

## Shape

The upload service is its own app, `apps/uploads` (port 3005), with its own database
([12](./12-services-and-modules.md)). It is the only writer to the S3 bucket and the only app with S3
credentials. Every object has exactly one row in its `files` table, and that row's id **is** the file id used
everywhere else.

```
browser ──user token──▶ uploads controller ─┐
API     ──app token───▶ internal controller ┴▶ StorageService → StorageRepository → its own database
                                                              → S3 adapter       → S3
```

- It checks the same access tokens and sessions as the API, with the providers of `@repo/backend/auth`. It never
  signs one.
- Its database URL is `UPLOADS_DATABASE_URL`. In development that is the API's database with `?schema=uploads`;
  in production another database. No join, key or query crosses the two.
- It has the API's error shape, throttling, Swagger (`/docs`), health check, CORS list and
  trust-proxy setting, but no BullBoard: it has no sign-in, and it could start the clean-up.

## Endpoints

| Endpoint                 | Who                                                                        |
| ------------------------ | -------------------------------------------------------------------------- |
| `POST /storage`          | a user with a confirmed email                                              |
| `POST /storage/avatar`   | the same, and a student or teacher not yet confirmed                       |
| `/storage/uploads/*`     | a user with a confirmed email, see [06](./06-video-upload-and-fetching.md) |
| `GET /storage/:id`       | the same; another person's private file is not found                       |
| `DELETE /storage/soft`   | `super_admin`                                                              |
| `POST /internal/files/*` | the API, with an app token                                                 |

| Internal route     | Body                                                | Does                                             |
| ------------------ | --------------------------------------------------- | ------------------------------------------------ |
| `images`           | multipart `file`, `id`, `name`                      | stores an image of a sign-up; a repeat is a noop |
| `claim`            | `user_id`, `purpose`, `type`, `at`, `ids?`, `urls?` | takes a user's files for a save                  |
| `unclaim`          | `ids`, `user_id`, `at`                              | undoes the claim made at `at`                    |
| `link`             | `ids`, `at`                                         | something saved uses them                        |
| `release`          | `ids`, `at`                                         | nothing uses them any more                       |
| `:id/playback-url` |                                                     | a short-lived link to a private file             |

## Upload

- `POST /storage` takes images only: JPEG, PNG, WebP or GIF, up to 5 MB each and 10 per request. Request field and
  response are lists, order preserved. `POST /storage/avatar` takes one, in the field `file`.
- A video is sent to S3 in parts, see [06](./06-video-upload-and-fetching.md). Its row has the status `uploading`
  until it is complete, and nothing finds it before. Its 7 days as an unused file start when it is ready.
- Images and started videos share one limit of 30 a minute per person.
- Keys are `public/YYYY/MM/<uuid>.<ext>` or `private/…`. Only a public file has a `url`.
- Per file: write the object, then create the row (name, mime type, size, key, `created_at`, `url`).
- **Compensating delete:** if the row write fails after the object write succeeded, the service removes
  the object, so no bucket object exists without a row.

## How the API uses it

The API keeps the file id, and for a public image a copy of its URL (`users.avatar_url`, `academies.logo_url`,
`courses.thumbnail_url`), so no list calls the upload service. A private video keeps only the id.

- **Signed in:** the browser uploads first and sends the id (`avatar_id`, `logo_id`, `thumbnail_id`, …). The API
  **claims** the file before it saves (below).
- **Sign-up** (register, register an academy, register from an invitation) is the one case where the API takes the
  image and forwards it, because the person has no token yet. The file is stored unlinked and without an uploader,
  and the `files.linked` event is saved in the same transaction as the account.
- **Failures.** A call times out after 5 seconds, 30 for a forwarded image. When the service is down, slow or
  answers wrongly, the API answers `503` `UPLOAD_SERVICE_UNAVAILABLE` and writes nothing. A sign-up without an
  image does not call it and works. A sign-up with an image fails as a whole: no account is made, and the person
  can sign up again, with or without the image. The API chooses the file's id before it sends it, so it releases
  the file even when the call timed out. When that release fails too, the file is never linked and runs out after
  7 days.

## Delete

- **Soft delete** sets `deleted_at` and nothing else. It is O(1) per file, which is why bulk delete stays
  fast: a hard delete is one S3 round trip per object and would grow with the request size.
- Bulk and tolerant: unknown or already-deleted ids are skipped, the response lists the ids that changed.
  The `where` includes `deleted_at: null` so the original timestamp is never overwritten.
- **Hard delete** (object + row) has no HTTP endpoint and no service method. Only the cleanup worker does it.

## Claims and links

`files.linked_at` says that something saved uses the file. It is stored on the file because this service has its
own database and cannot look for references elsewhere.

An upload starts unlinked, with `uploaded_by`. A feature that saves a new file id first **claims** it, so that one
upload cannot be used twice. It is one rule for avatars, logos, thumbnails, intro and lecture videos and new images
in a text:

- Only the uploader can claim an unused file, so nobody can use another person's private video by guessing or
  copying its id.
- A claim is one conditional update. It sets `linked_at`, empties `uploaded_by` and records `claimed_by` and
  `claimed_for` (`avatar`, `logo` or `course`). A claim of several files takes all or none.
- The same user can claim the file again for the same purpose, so a save whose answer was lost can be tried again.
  Anything else gets `409` `FILE_ALREADY_USED`.
- Within a purpose the API keeps a file in one place: an avatar or a logo is held by one row, checked in the
  transaction that saves it, and a thumbnail or a video by one course or lecture. Images in texts can be shared by
  the courses that hold them. A text asks the upload service only about images its course does not hold yet.
- When the save fails, the API undoes what it claimed for the first time, naming the time of the claim, so a later
  claim is not undone. The files are unused again: the save can be tried again, and they run out after 7 days.
- A released file cannot be claimed again.

**Accepted:** if the API stops between a claim and its save, or the answer of a claim is lost and the save is never
tried again, the file stays linked and nothing uses it. This needs a crash or a timeout at that moment and costs one
object. Such a file is a row with `claimed_by` whose id no column of the API holds.

The API reports releases, and links of saved files, with the `files.released` and `files.linked` outbox events
([12](./12-services-and-modules.md)). Their handler calls this service, so a call that fails is retried. A link
also takes back a release that another save made while this one was under way.

`GET /storage/:id` shows a private file to who uploaded or claimed it.

## Cleanup worker

BullMQ `StorageProcessor`, schedule registered with `upsertJobScheduler` in `onModuleInit` (weekly, Sunday
00:00). One run does three steps, in this order:

1. **Ask the API to deliver** its waiting outbox events (`POST /internal/events/deliver`, with an app token), so
   that a link that is already saved wins. If the API cannot be reached, or an event about files (`files.*`) still
   waits, the run stops, removes nothing and logs why. Other events that fail do not stop it.
2. **Remove** the files that were soft-deleted more than an hour before. The hour lets a save that was already
   under way link its file again. For each file it first **claims** the row (`purge_claimed_at`), in one
   statement that applies only while the row is still soft-deleted, then deletes the object, then the row.
   `link` ignores a claimed row, so a late link can never bring back a file whose object is gone.
3. **Expire**: soft-delete the files with an empty `linked_at` that are older than 7 days. `deleted_at` is the
   time they ran out, not now, so any save after that still links them. The next run removes them.

| Order                              | Result                                               |
| ---------------------------------- | ---------------------------------------------------- |
| link, then claim                   | the file is live again and the claim changes nothing |
| claim, then link                   | the link is ignored                                  |
| release, then a later link         | the link wins, in whatever order they are delivered  |
| crash after the claim, or after S3 | the next run claims the row again and finishes       |
| crash between the steps            | the next run starts over; every step can be repeated |

- Pages through rows (100 per page) so memory stays bounded for any backlog.
- A failing file is logged and left for the next run; the run reports removed/failed counts.

## Decisions

| Decision                           | Why                                                                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| Stable public `url` column         | Phase 1 content (avatars, banners, covers) is public. Private files: see video doc. |
| Weekly cleanup, no retention       | Matches the previous service. Cost: a soft delete is unrecoverable within a week.   |
| Allow-list by content              | The type is read from the first bytes. Images 5 MB, MP4 5 GB. No SVG.               |
| Ownership checks left to consumers | The service has no notion of owners; feature modules add access rules.              |
| The clean-up asks before removing  | A link saved in the API but not delivered must still save its file.                 |

## Moving the files out of the API's database

For a database that already holds files. Stop every app first.

1. `pnpm --filter uploads run db:deploy`
2. `pnpm --filter uploads run db:copy-files`
3. `pnpm --filter @repo/db run db:deploy`

The script copies every row of `files` (ids, keys, URLs, dates and links unchanged) and records when it did. The
API's migration copies the URLs into `avatar_url` and `logo_url` and drops the table, and refuses to run while
`files` has a row that is newer than that record. The script can be run again. A fresh database needs no script.

If step 3 ran first and failed, run steps 1 and 2, then
`pnpm --filter @repo/db exec prisma migrate resolve --rolled-back 20261226000000_move_files_to_uploads` and step 3.
