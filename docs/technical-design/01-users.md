# Users

- **Implements:** `001-users`
- **Status:** Implemented

One `users` table holds every account, whatever the role.

| Field                            | Notes                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| `id`                             | UUID                                                                                 |
| `email`                          | unique                                                                               |
| `hashed_password`                | nullable; `null` means the password is not set yet, so login is refused              |
| `name`                           |                                                                                      |
| `role`                           | `student`, `teacher`, `academy_moderator`, `admin`, `super_admin`; default `student` |
| `confirmed`                      | email confirmed, default `false`                                                     |
| `bio`, `gender`, `date_of_birth` | **optional**                                                                         |
| `avatar_id`                      | optional, a file from the file service                                               |
| `group_id`                       | optional, only an `admin` ever has one                                               |
| `created_at`, `updated_at`       |                                                                                      |
| `deleted_at`                     | soft delete                                                                          |

`bio`, `gender` and `date_of_birth` exist on every user but are optional, so moderators (admins and
super admins) may leave them empty.

## Creation

- `POST /users` takes no password: it stores `null` and emails a link to set one (see
  [02-auth.md](./02-auth.md#passwords)). Self-registration and the seeds store a hash.
- `confirmed` is never accepted from a request; every new account starts unconfirmed.
- `email` stays unique across soft-deleted rows, so creating a user with a deleted account's email
  updates that row: it clears `deleted_at`, `group_id` and `confirmed`, stores the new password value, and
  overwrites every profile field, with `null` for those not given. The old avatar file is soft-deleted.
  The row is claimed only while it is still deleted, so of two simultaneous sign-ups the second gets `409`
  `EMAIL_ALREADY_EXISTS`. A new email is claimed in the same way, with an insert that skips a duplicate.
- `POST /auth/register/academy` saves the user, the academy and its `owner` membership in one nested write,
  also when it reuses a deleted row. Memberships that ended with the old account stay ended. If the write
  fails, the uploaded avatar and logo are soft-deleted.

## Main role

`PATCH /users/me` accepts `role` (`student` or `teacher`) only while the stored role is `academy_moderator`.
Otherwise it answers `409` `ROLE_CANNOT_BE_CHANGED`, also to the second of two simultaneous requests. Access
tokens show the new role after their next refresh.

## Academies

- `GET /users/me` and `GET /users/:id` add `academies: [{ id, name, logo, role }]`, active memberships only.
  It is `null` when the caller is an admin without `academies:read`. Other user responses do not have the
  field.
- `GET /users/me` also has `permissions`. See [02-auth.md](./02-auth.md).
- `GET /users?academy_id=` keeps only the active members of that academy. It is ignored without
  `academies:read`.

## Deletion

`DELETE /users/:id` refuses the owner of an academy with `409` `USER_OWNS_ACADEMY`. Otherwise one transaction
sets `deleted_at` on the user and on their active memberships. Creating an academy and deleting a user both
lock the user's row first, so a deleted account can never own an academy.
