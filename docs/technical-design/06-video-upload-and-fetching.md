# Video upload and fetching

- **Implements:** `007-video-upload`, `014-progress-tracking` (access gate)
- **Status:** Accepted, in three steps. Steps 1 and 2 are implemented — see [Order](#order)
- **Builds on:** [05-file-upload.md](./05-file-upload.md)
- **Blocks:** course authoring and purchase. No paid content may be uploaded before this lands.

## Problem

The file service stores a permanent public `url`. For a paid lecture that leaks forever the moment one
buyer shares the link, and a single-request upload cannot carry a large video reliably.

## Order

1. **Private files** (T-039): sections 1 and 3. Done.
2. **Resumable upload** (T-006): section 2, in the upload service of
   [12](./12-services-and-modules.md), MP4 up to 5 GB. Done. It replaced the first route, which took a video in one
   request.
3. **Streaming** (T-046): replaces what section 3 returns. Nothing else changes.

## 1. Public vs private objects

- Bucket keys are split by prefix: `public/…` (avatars, banners, covers, lecture images) and
  `private/…` (lecture video). A bucket policy makes only `public/*` readable; S3 Block Public Access
  stays on for everything else.
- `File` gains a `visibility` (`public` | `private`). **`url` is stored only for public files**; private
  files have none, so nothing can serve them by accident.
- Visibility is decided at upload, from the endpoint used, not from client input.

## 2. Upload (multipart, resumable)

The bytes go from the browser straight to S3: the upload service only brokers the S3 multipart protocol. Every video
goes this way; a small one is an upload of one part.

| Route, under `/storage/uploads` | Body                              | Does                                                     |
| ------------------------------- | --------------------------------- | -------------------------------------------------------- |
| `POST /`                        | `name`, `size`                    | starts the S3 upload; answers the file id and part size  |
| `GET /:id`                      |                                   | the status and which parts arrived                       |
| `POST /:id/part-urls`           | `part_numbers`, up to 100         | a presigned `PUT` URL for each, for an hour              |
| `POST /:id/parts`               | `parts` (number, ETag), up to 100 | records what S3 took                                     |
| `POST /:id/complete`            |                                   | puts the parts together, checks the file, makes it ready |
| `DELETE /:id`                   |                                   | cancels it and removes what arrived                      |

All are for a user with a confirmed email, and answer `404` `UPLOAD_NOT_FOUND` to anyone but the uploader.

- **Data.** `files.status` is `uploading` or `ready`. `multipart_uploads` holds the S3 upload id, the part size and
  the last activity; `uploaded_parts` the number and ETag of each part. Both are gone once the file is ready.
- **Not ready means not there.** No other route and no claim finds a file that is `uploading`, so nothing can use or
  play it.
- **Parts** are 8 MB, 640 for 5 GB; S3 allows 10,000. The size of a part is in its signature, so a URL cannot carry
  more than was declared.
- **`complete`** can be repeated and called twice at once: every call answers with the same file. S3 puts the parts
  together, then the service reads the size and the first bytes. A size that is not the declared one
  (`UPLOAD_SIZE_MISMATCH`) or a file that is not an MP4 (`UNSUPPORTED_FILE_TYPE`) removes everything. A missing part
  (`UPLOAD_INCOMPLETE`) keeps the rest. When S3 does not take a recorded ETag, the answer is the same and the records
  are dropped, so that the parts are sent again.
- **Limits:** 5 GB (`PAYLOAD_TOO_LARGE`), 10 open uploads per person (`UPLOAD_LIMIT_REACHED`; the one idle for the
  longest gives way when that is an hour or more), 30 starts a minute
  together with images, and 600 calls a minute for the two routes about parts.

**Idle clean-up.** An hourly BullMQ job (`idle-uploads`) discards uploads without activity for 4 hours. Activity is a
start, or signing, recording or completing. An upload that is idle for that long is refused even before the job ran. The job
reads 100 uploads at a time, and stops when none of a page can be removed.

Every step that goes on with an upload first moves `last_activity_at` in one statement, which applies only while the
upload is neither idle nor being removed. A removal first sets `aborting_at`, then aborts on S3, deletes the object
and deletes the rows.

| At the same time          | Result                                                                       |
| ------------------------- | ---------------------------------------------------------------------------- |
| job and `complete`        | whoever changes the row first wins: the file is ready, or `UPLOAD_NOT_FOUND` |
| cancel during `complete`  | the file does not become ready, and its object is deleted                    |
| `complete`, then a cancel | the cancel finds nothing and the file stays                                  |
| crash during a removal    | the row stays marked, and a later run of the job finishes it                 |
| crash after S3 completed  | `complete` can be called again and finishes it                               |

### Client

`components/video-field` in `@repo/frontend-features`: Uppy (`@uppy/core`, `@uppy/aws-s3`) without its interface. It is
loaded when a video is sent, not with the page.

- The plugin expects to do every step on S3 with signed URLs. `UploadRequests` does the steps that belong to the
  upload service and hands the plugin the XML that S3 would answer, as a `data:` URL. Parts get the real S3 URL.
- URLs are asked for 20 at a time, and parts are recorded once a second, so a large file needs few requests. A request
  that fails for a passing reason is tried again for half a minute.
- `localStorage` remembers one unfinished upload per person and form (id, name, size and last change of the file).
  Golden Retriever keeps files up to 10 MB in IndexedDB for 4 hours. A larger file is picked again and compared by
  name, size and last change.
- The tab that sends holds a Web Lock. Another tab with the same form says so and offers nothing.
- A connection that breaks without the browser noticing is tried again every 15 seconds, for about 15 minutes.
- A form that exists can be saved during an upload and stays open for it. The finished video is an unsaved change.
- A video that is complete but whose form was not saved is not offered again. It runs out like any unused file.

### Bucket settings

The bucket needs these CORS rules, with the origins of the client in each environment. Without them the browser may
not send a part or read its `ETag`.

```json
[
  {
    "AllowedOrigins": ["https://<client domain>", "http://localhost:3001"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

The access key needs `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` and `s3:AbortMultipartUpload`. A lifecycle rule
that aborts incomplete multipart uploads after 7 days is a cheap second net for what a crash leaves behind.

## 3. Fetching (private playback)

A lecture holds a file id, never a URL. The URL is produced per request:

```
GET /lectures/:id/video  →  access check  →  presigned GET URL (short TTL)
```

Access check, in order:

1. Demo lecture → allowed for anyone.
2. The writer of the course, the academy's owner and moderators, and an admin with the permission → allowed.
3. Otherwise the student must own the course (owned list) — closed courses included.
4. The lecture must be unlocked for that student (progress sequence).

A locked lecture serves neither video nor content (business story 014).

- **Player:** Video.js 10 (`@videojs/react`). The page shows a poster and asks for the URL only when the person
  presses play. It plays HLS too, so step 3 keeps it.
- The intro video of a published course is private in storage too, and its URL is given to anyone.
- TTL: minutes, long enough to start playback; the player re-requests on expiry. Exact value is a
  config, not a constant.
- The presigned URL is the capability: it is not logged and not cached by the API.
- Streaming goes direct from S3 (range requests) — the API never proxies video bytes.

### What step 1 built

- `GET /lectures/:id/video` and `GET /courses/:id/intro-video` answer `{ url, expires_at }` with
  `Cache-Control: no-store`, to callers who hold `courses:read_content` on the course.
- The URL lasts `VIDEO_URL_TTL_SECONDS`, 15 minutes when it is not set. The API checks the access, then asks the
  upload service to sign it.
- Demo lectures, students who own the course, the progress lock and the public intro video come with the catalogue
  and purchases.

## Proposed: HLS streaming (to check later)

Not decided. Replaces the presigned-MP4 delivery in section 3 if adopted.

- **No full download.** HLS splits a video into 4-6 second segments, so playback starts after a few,
  seeking fetches only the target, and quality switches per segment.
- **Flow:** multipart upload → S3 original → conversion → S3 HLS output → CloudFront → player. The bucket
  is private, readable only by CloudFront. After the section 3 access check, the API issues short-lived
  **signed cookies** (not URLs: HLS is hundreds of requests). The video is `processing` until `ready`.
- **Conversion:** H.264 + AAC, 360p to 1080p. Keep the original privately for re-encoding.
- **Who converts and delivers:** AWS MediaConvert + CloudFront (leaning), an FFmpeg worker, or a managed
  service (Cloudflare Stream, Mux, Bunny). Cloudflare in front of S3 is a poor fit. Decide on hours of
  video in year one and who runs the pipeline.
- **Protection:** private bucket and signed cookies from the start. Later: watermark, AES-128 HLS. DRM is
  skipped at this size. Screen recording cannot be stopped.

## Proposed: live sessions (to check later)

Not decided. Serves stories 025 and 026. Live video is bought from a provider, not built.

- **Two modes, chosen by the teacher and priced differently:** interactive (WebRTC, students can speak;
  LiveKit) costs more, broadcast (RTMP in, HLS out; Amazon IVS) costs less. One internal interface hides
  the mode; the price per mode is configuration (stories 019, 023).
- **Flow:** "Start" creates a room or stream and gives the teacher a publish token. A booked student gets
  a short-lived view token. The provider records to S3, an idempotent webhook marks the session finished,
  and the recording goes through the same conversion into its lecture. Missed sessions play like any
  recorded lecture.
- **Failures:** teacher disconnect (allow rejoin), recording never arrives (mark `recording_missing`,
  alert), viewer cap, expiring tokens.

## Open questions

- Whether `ready` also waits on a virus check.
- Whether to launch with one live mode or both.
