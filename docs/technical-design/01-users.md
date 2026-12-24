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
