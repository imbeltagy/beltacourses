# File upload service

- **Implements:** `005-file-upload`
- **Status:** Implemented

## Shape

`StorageService` in `apps/api/src/storage` is the only writer to the S3 bucket. Every object has
exactly one metadata row in Postgres, and that row's id **is** the file id used everywhere else. Nothing
outside the module deals with buckets, keys or vendors.

```
controller (api) → StorageService → StorageRepository → Prisma
                                  → S3 adapter        → S3
```

## Upload

- `POST /storage` takes images only: JPEG, PNG, WebP or GIF, up to 5 MB each and 10 per request. Request field and
  response are lists, order preserved, so a single file is a one-element array.
- `POST /storage/videos` takes one MP4 up to 200 MB. It is private, goes through a temporary file that is always
  removed, and is never whole in memory.
- Both need a signed-in user with a confirmed email, and share one limit of 30 uploads a minute per person.
- Keys are `public/YYYY/MM/<uuid>.<ext>` or `private/…`. Only a public file has a `url`.
- Per file: write the object, then create the row (name, mime type, size, key, `created_at`, `url`).
- **Compensating delete:** if the row write fails after the object write succeeded, the service removes
  the object, so no bucket object exists without a row.

## Delete

- **Soft delete** sets `deleted_at` and nothing else. It is O(1) per file, which is why bulk delete stays
  fast: a hard delete is one S3 round trip per object and would grow with the request size.
- Bulk and tolerant: unknown or already-deleted ids are skipped, the response lists the ids that changed.
  The `where` includes `deleted_at: null` so the original timestamp is never overwritten.
- **Hard delete** (object + row) has no HTTP endpoint and no service method. Only the cleanup worker does it.

## Links

`files.linked_at` says that something saved uses the file. It is stored on the file because this service will
have its own database ([12](./12-services-and-modules.md)) and cannot look for references elsewhere.

- An upload starts unlinked. The feature that saves the file id links it, and unlinks (soft-deletes) it when it
  is no longer used.
- `uploaded_by` holds the uploader. A feature accepts a new file id only from its uploader, so nobody can use
  another person's private video by guessing or copying its id.
- The migration links every file that exists.

Other modules use `StorageFacade` to look files up and to sign playback URLs, and report links and releases with
the `files.linked` and `files.released` events ([12](./12-services-and-modules.md)). A new avatar or academy logo is
linked on save, and the one it replaces is released.

`GET /storage/:id` answers `FILE_NOT_FOUND` for another person's private file.

## Cleanup worker

BullMQ `StorageProcessor`, schedule registered with `upsertJobScheduler` in `onModuleInit` (weekly, Sunday
00:00). One run does three steps, in this order:

1. **Deliver** the waiting outbox events, so that a link that is already saved wins. If one fails, the run stops
   and removes nothing.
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
| Allow-list by content              | The type is read from the first bytes. Images 5 MB, MP4 200 MB. No SVG.             |
| Ownership checks left to consumers | The service has no notion of owners; feature modules add access rules.              |
