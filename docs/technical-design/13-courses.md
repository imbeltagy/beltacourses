# Courses

- **Implements:** `008`, `009`, `011`, `014`, `034`, `037`, and the course part of `024`
- **Status:** Accepted, being built. Courses, modules, lectures, their management lists, publishing, closing and the
  catalogue, the saved and owned lists and progress are done, in the API and the frontend.
- **Builds on:** [05](./05-file-upload.md), [06](./06-video-upload-and-fetching.md),
  [10](./10-resource-access.md), [12](./12-services-and-modules.md)

One module, `apps/api/src/courses`. It holds courses, modules, lectures, the saved and owned lists, progress and the
catalogue. Purchases are in [14](./14-purchases.md).

## Model

Ids of users, academies and files are plain columns.

| Table                 | Columns                                                                                                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `courses`             | `title`, `description`, `introduction` (Markdown), `thumbnail_id`, `thumbnail_url`, `intro_video_id?`, `price_cents?`, `status` (`draft`, `published`, `closed`), `published_at?`, `closed_at?`, `author_id?`, `academy_id?`, `deleted_at?`, timestamps |
| `course_modules`      | `course_id`, `title`, `description?`, `position`                                                                                                                                                                                                        |
| `lectures`            | `course_id`, `module_id`, `title`, `description?`, `content`, `video_id?`, `is_demo`, `position`                                                                                                                                                        |
| `course_files`        | `file_id`, `url`, `course_id`, `lecture_id?`: which text uses which image                                                                                                                                                                               |
| `saved_courses`       | `user_id`, `course_id`                                                                                                                                                                                                                                  |
| `owned_courses`       | `purchase_id` (key), `user_id`, `course_id`, `revoked_at?`                                                                                                                                                                                              |
| `lecture_completions` | `user_id`, `lecture_id`, `course_id`, `first_completed_at?`, `completed_at?`                                                                                                                                                                            |

- Money is integer cents, as in [09](./09-finance-service.md).
- A course has an `author_id`, an `academy_id`, or both. A teacher of an academy is the author of what they create
  there. A course made by the owner or a moderator has only the `academy_id`, because staff write for the academy
  and not in their own name. A course without an academy belongs to its creator.

## Images in Markdown

The Markdown holds the public URL. On save, inside one transaction:

1. Read the image URLs from the Markdown.
2. An image that is not from our storage is refused with `INVALID_CONTENT_IMAGE`, because its owner could change it
   or track readers.
3. A URL new to this text must belong to a file the caller uploaded, or to another text of the same course. It is
   claimed from the upload service before the save ([05](./05-file-upload.md#claims-and-links)).
4. Write the `course_files` rows of this text, and the events that link the new files and release a file that no
   text uses any more.

`course_files` allows one image in two lectures: removing it from one keeps it in the other.

A thumbnail, an intro video or a lecture video is used in one place only (`FILE_ALREADY_USED`), so sending a form
twice creates one course.

## Management API

| Endpoint                                                                    | Permission                                      |
| --------------------------------------------------------------------------- | ----------------------------------------------- |
| `POST /courses`                                                             | main role teacher, or `academies:create_course` |
| `GET /courses` (every course)                                               | `courses:read`, admins only                     |
| `GET /courses/mine`                                                         | client roles                                    |
| `GET /academies/:academyId/courses`                                         | `academies:read_courses`                        |
| `GET /courses/:courseId`                                                    | `courses:read`                                  |
| `PATCH /courses/:courseId`, `POST …/modules`, `PUT …/outline`               | `courses:update`                                |
| `PUT /courses/:courseId/price`                                              | `courses:set_price`                             |
| `DELETE /courses/:courseId`                                                 | `courses:delete`                                |
| `PATCH`, `DELETE /modules/:moduleId`, `POST …/lectures`                     | `courses:update`                                |
| `GET /lectures/:lectureId`, `…/video`, `GET /courses/:courseId/intro-video` | `courses:read_content`                          |
| `PATCH`, `DELETE /lectures/:lectureId`                                      | `courses:update`                                |

- In the list of an academy, a teacher gets only the courses they wrote.
- The price has its own route, so the writer of an academy's course cannot set it. It is `0` or from `100` to
  `1000000` cents.
- `PUT /courses/:courseId/outline` takes every module and lecture once, in order, and moves lectures between
  modules. A list that no longer matches the course is `409` `COURSE_OUTLINE_CHANGED`.
- Changes to one course wait for each other, on a lock of the course row.
- A deleted module or lecture is removed for good and releases its files. A deleted course is only soft-deleted and
  keeps them.

## Publishing

| Endpoint                            | Permission        | From        | To          |
| ----------------------------------- | ----------------- | ----------- | ----------- |
| `POST /courses/:courseId/publish`   | `courses:publish` | `draft`     | `published` |
| `DELETE /courses/:courseId/publish` | `courses:publish` | `published` | `draft`     |
| `POST /courses/:courseId/close`     | `courses:close`   | `published` | `closed`    |

- Deleting an account emits `user.deleted` from iam, and courses closes the person's published courses that have no
  academy. It closes only those published before the deletion, so a late or repeated event touches nothing else.
- Any other status is `409` `COURSE_STATUS_CONFLICT`. Back to draft empties `published_at`.
- A draft that lacks something is `409` `COURSE_NOT_PUBLISHABLE`. The error keeps the shape `{ code, error, message? }`,
  so what is missing is on `GET /courses/:courseId`: `missing_to_publish` (`price`, `lectures`, `lecture_content`,
  `profit_share`) and `empty_lecture_ids`. A lecture is empty without a video and with only blank content.
- A published course stays publishable: a change to its lectures that would break this is `409`
  `PUBLISHED_COURSE_INCOMPLETE`. It is checked after the write, in the same transaction, on the lock of the course,
  so it cannot lose a race with publishing. A price cannot be removed, and a share is never taken away.
- Back to draft and delete are `409` `COURSE_HAS_PURCHASES` once the course has a purchase
  (see [14](./14-purchases.md)).

## Who holds what

| Who                                 | Permissions                                              |
| ----------------------------------- | -------------------------------------------------------- |
| Writer of their own course          | all of the below                                         |
| Writer in an academy, active member | `courses:read`, `courses:read_content`, `courses:update` |
| Writer who left the academy         | `courses:read`, `courses:read_content`                   |
| Academy owner and moderator         | all of the below                                         |
| Student who owns the course         | `courses:read`, and lectures through the progress gate   |
| Admin                               | what the group holds                                     |

All: `courses:read`, `courses:read_content`, `courses:update`, `courses:set_price`, `courses:publish` (also back to
draft), `courses:close`, `courses:delete`.

- `courses:read` is about the management view. The public page of a published course needs no permission.
- Anyone, also a guest, holds `courses:read_content` for the demo lectures and the intro video of a published course
  (see [10](./10-resource-access.md)).
- Rows of the management lists carry `lecture_count` and the permissions the caller holds on that course.
- A new course for an academy needs `academies:create_course`: owner, moderators and teachers. A new course of one's
  own needs the main role `teacher`.

## Writing in the client app

- `/teaching` lists the courses the caller writes; `/teaching/[id]` holds the tabs Details, Curriculum and Price and
  publish, and the open lecture is in the URL. The academy page has a Courses tab.
- The price preview shows each part of a sale in money, rounded as in [14](./14-purchases.md).
- The outline is a React Aria tree, so modules and lectures move by drag and by keyboard. It shows the new order at
  once and sends the whole outline; a refusal brings back the server's order.
- Files upload when picked. Saving waits for running uploads.
- A lecture with unsaved changes asks before the person leaves: links, "back", reload and menu items.

## Learning in the client app

| Route                              | Page                                                                        |
| ---------------------------------- | --------------------------------------------------------------------------- |
| `/my-courses`                      | Purchased courses with progress, and the saved ones (`?tab=saved`)          |
| `/courses/[id]/lectures/[lecture]` | A lecture. Owners learn, writers look through, everyone else gets the demos |

- The lecture page is public, because a demo is. It asks `viewer` to know who is looking.
- A locked lecture opened by its address says why and links to the one to complete first.
- A video that ends suggests marking the lecture complete and never does it.
- `/courses/[id]` shows an owner the progress instead of the price.

## Public pages in the client app

| Route                    | Page                                                                  |
| ------------------------ | --------------------------------------------------------------------- |
| `/`                      | Home: introduction and the newest courses                             |
| `/search`                | Search and catalogue; the applied types and filters are in the URL    |
| `/courses/[id]`          | Course, with its demo lectures                                        |
| `/teachers/[id]`         | Teacher                                                               |
| `/academies/[id]/public` | Academy. `/academies/[id]` is the members' page, which needs a log-in |

A server component cannot fetch, so these pages have a generic title and description.

## Courses in the admin app

- `/courses` lists every course (`courses:read`), and the academy page has the same list for one academy. Both use
  `GET /courses`, the second with `academy_id`: `academies:read_courses` belongs to members and no admin group can
  hold it, so an admin lists the courses of an academy only with `courses:read`.
- `/courses/:id` is read only, with an `Edit course` dialog and the status actions. The buttons follow the
  `permissions` of the course. Details and price are two requests, and only what changed is sent.
- An admin changes the title, description, thumbnail and price. The introduction and the curriculum stay with the
  course writer.
- `GET /courses/:courseId` gives `published_at` and `closed_at`, so the page shows the date of its status.
- The numbers of students, sales and engagement come with T-034.

## Progress

- A row in `lecture_completions` means the lecture is open to the student for good. `first_completed_at` is set once
  it was completed and never emptied; `completed_at` is emptied by an undo. A row with neither was only opened.
- A lecture is open when it is a demo, has a row, is the first that is not a demo, or follows a lecture that was
  completed once. "Follows" is read over the lectures that are not demos: a demo opens nothing.
- What the sequence opens is stored as a row on first need: when the progress is read or completed, and when the
  lecture is asked for. So adding, moving or deleting lectures never locks it again. A lecture added after the last
  completed one is open through the same rule.
- A demo stores nothing, unless it is completed. Switched to a normal lecture it joins the sequence, and a completion
  made while it was a demo then counts. Switched to a demo, what was opened stays open.
- The order runs across modules. The percentage is the rows with `completed_at` divided by the lectures now, rounded
  down, so 100 means every lecture. A refund keeps the rows, and buying again finds them.

## Lists and owners

| Endpoint                                          | Who                                                       |
| ------------------------------------------------- | --------------------------------------------------------- |
| `GET /courses/:courseId/viewer`                   | client roles: saved, owned, can watch, last paid purchase |
| `GET /saved-courses`, `PUT`, `DELETE …/:courseId` | client roles                                              |
| `GET /saved-courses/ids`                          | client roles: all ids at once, for the hearts             |
| `GET /my-courses`                                 | client roles, confirmed email                             |
| `GET /courses/:courseId/progress`                 | the owner                                                 |
| `PUT`, `DELETE /lectures/:lectureId/completion`   | the owner, on an open lecture                             |

- The owned list is filled by `purchase.completed` and emptied by `purchase.refunded`. It keeps one row per purchase,
  and a refund marks the row (also before it exists), so a late or repeated event cannot give the course back.
- The request that completes or refunds a purchase waits for these events, so access is right in the next request.
  When that fails, the queue retries.
- The access check reads the owned rows: an owner holds `courses:read`, and `courses:read_content` except on a locked
  lecture. A closed course keeps working for them.
- The public course page is not changed. The client asks `viewer` and the pending purchase next to it.

## Catalogue

Public endpoints, one per type: courses, teachers and academies. The page asks only for the selected types. Matching
uses Postgres `ILIKE`, with `%` and `_` of the search escaped. Teachers and academies are found in two steps: the ids
that have a published course, then their names from the iam and academies facades.

| Endpoint                              | Gives                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `GET /catalogue/courses`              | Published courses, newest first by `(published_at, id)`                |
| `GET /catalogue/courses/:courseId`    | The public page: introduction and outline, no lecture content          |
| `GET /catalogue/teachers` and `/:id`  | Name, image, bio and the number of published courses                   |
| `GET /catalogue/academies` and `/:id` | Name, logo, description and count; one academy also lists its teachers |

- Courses filter by `search`, `price_min`, `price_max`, `published_from`, `published_to` (UTC days), `author_id` and
  `academy_id`. A teacher or academy page lists its courses through these filters.
- Each course in the catalogue, the saved list and the owned list has `lecture_count` and `has_free_demo`. The count
  takes every lecture, as the outline of the public page does. `has_free_demo` means that one of them is a demo. Both
  are read together with the courses, not once per course.
- Draft, closed and deleted courses are `404`. An email is never returned or searched.
- An academy's page lists only its current members.
- The search scans the published courses. A trigram index (`pg_trgm`) is for when that gets slow.
