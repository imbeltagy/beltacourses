# Courses

- **Implements:** `008`, `009`, `011`, `014`, `034`, `037`, and the course part of `024`
- **Status:** Accepted, being built. Courses, modules, lectures and their management lists are done, in the API and
  in the client app.
  Publishing, closing, the saved and owned lists, progress and the catalogue are not.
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
| `owned_courses`       | `user_id`, `course_id`, `purchase_id`                                                                                                                                                                                                                   |
| `lecture_completions` | `user_id`, `lecture_id`, `course_id`, `completed_at?`                                                                                                                                                                                                   |

- Money is integer cents, as in [09](./09-finance-service.md).
- A course has an `author_id`, an `academy_id`, or both. A teacher of an academy is the author of what they create
  there. A course made by the owner or a moderator has only the `academy_id`, because staff write for the academy
  and not in their own name. A course without an academy belongs to its creator.

## Images in Markdown

The Markdown holds the public URL. On save, inside one transaction:

1. Read the image URLs from the Markdown.
2. An image that is not from our storage is refused with `INVALID_CONTENT_IMAGE`, because its owner could change it
   or track readers.
3. A URL new to this text must belong to a file the caller uploaded, or to another text of the same course.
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
- A new course for an academy needs `academies:create_course`: owner, moderators and teachers. A new course of one's
  own needs the main role `teacher`.

## Writing in the client app

- `/teaching` lists the courses the caller writes; `/teaching/[id]` holds the tabs Details and Curriculum, and the
  open lecture is in the URL. The academy page has a Courses tab.
- The outline is a React Aria tree, so modules and lectures move by drag and by keyboard. It shows the new order at
  once and sends the whole outline; a refusal brings back the server's order.
- Files upload when picked. Saving waits for running uploads.
- A lecture with unsaved changes asks before the person leaves: links, "back", reload and menu items.

## Progress

- A completion row means the lecture was completed at least once. Undoing empties `completed_at` and keeps the row,
  so the next lecture stays open.
- A lecture is open when it is the first one, when it has a row itself, or when the one before it has a row.
- Percentage: rows with `completed_at` divided by the lectures of the course now.

## Catalogue

Public endpoints, one per type: courses, teachers and academies. The page asks only for the selected types. Matching
uses Postgres `ILIKE`. Teachers and academies are found in two steps: the ids that have a published course, then
their names from the iam and academies facades.
