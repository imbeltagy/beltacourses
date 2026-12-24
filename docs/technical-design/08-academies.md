# Academies

- **Implements:** `022-academy-accounts`, `035-academy-staff`, and the teacher share of `024`
- **Status:** Implemented, with the share screens in both apps. The split of a sale (024) comes with [purchases](./14-purchases.md).
- **Builds on:** [02-auth.md](./02-auth.md), [10-resource-access.md](./10-resource-access.md),
  [11-email-confirmation.md](./11-email-confirmation.md)

## Two kinds of role

- `Role` is the account's main role: `student`, `teacher`, `academy_moderator`, `admin`, `super_admin`.
- `AcademyRole` is a member's role in one academy: `owner`, `academy_moderator`, `teacher`. A `student`
  value is added when students can join.

The two are independent. Rights inside an academy come only from `AcademyRole`, and always for the academy
in the request: the owner of A has nothing in B.

## Model

- `academies`: `name`, `description?`, `logo_id?` (a file), timestamps. `tenant_id` and the wallet come with
  [07](./07-tenancy-and-courses.md) and [09](./09-finance-service.md).
- `academy_members`: `academy_id`, `user_id`, `role`, `joined_at`, `deleted_at?`. Unique per
  `(academy_id, user_id)`. A partial unique index allows one `owner` per academy.
- `academy_invitations`: `academy_id`, `email`, `role`, `token_hash` (unique), `status` (`pending`,
  `accepted`, `declined`, `cancelled`), `expires_at`, `invited_by?`, timestamps. A partial unique index
  allows one `pending` row per `(academy_id, email, role)`. Expired is not stored: it is `pending` with
  `expires_at` in the past, and inviting again replaces it.

`deleted_at` on a member means they left, were removed or their account was deleted. Rejoining clears it on
the same row, and sets the new `role` and `joined_at`.

## Registration

| Endpoint                         | Creates, in one transaction                                                |
| -------------------------------- | -------------------------------------------------------------------------- |
| `POST /auth/register`            | A student or teacher                                                       |
| `POST /auth/register/academy`    | An `academy_moderator`, the academy and the `owner` membership             |
| `POST /auth/register/invitation` | A confirmed account whose main role is the invited one, and its membership |
| `POST /auth/check-email`         | Nothing. `204`, or `409` `EMAIL_ALREADY_EXISTS`. Used after the first step |

- The invitation variant takes `invitation_token`, `name`, `password` and an optional `avatar`. Email and role
  come from the invitation, never from the body.
- All four are public and use the sign-in rate limit. Sign-up already reveals whether an email is used, so
  `check-email` reveals nothing new.
- Uploaded files are removed if the transaction fails.

`PATCH /users/me` accepts `role`, only `student` or `teacher`, and only while the main role is
`academy_moderator`; otherwise `409` `ROLE_CANNOT_BE_CHANGED`. The web app refreshes its tokens afterwards.
Other sessions pick the role up at their next refresh.

## Endpoints

| Endpoint                                                       | Permission                                        |
| -------------------------------------------------------------- | ------------------------------------------------- |
| `GET /academies` (search, pages)                               | `academies:read`, admins only                     |
| `POST /academies`                                              | main role student, teacher or academy moderator   |
| `GET /academies/:academyId`                                    | `academies:read`                                  |
| `PATCH /academies/:academyId`                                  | `academies:update`                                |
| `GET /academies/:academyId/members` (search, role, status)     | `academies:read_members`                          |
| `DELETE /academies/:academyId/members/me`                      | `academies:leave`                                 |
| `DELETE /academies/:academyId/members/:userId`                 | `academies:remove_member`                         |
| `GET /academies/:academyId/invitations` (search, role, status) | `academies:read_invitations`                      |
| `POST /academies/:academyId/invitations`                       | `academies:send_invitation`                       |
| `POST /academies/:academyId/invitations/:invitationId/resend`  | `academies:send_invitation`                       |
| `DELETE /academies/:academyId/invitations/:invitationId`       | `academies:cancel_invitation`                     |
| `POST /invitations/lookup`                                     | public, the token is in the body                  |
| `POST /invitations/accept`, `POST /invitations/decline`        | signed in as the invited email, token in the body |
| `GET /academies/:academyId/courses` ([13](./13-courses.md))    | `academies:read_courses`                          |
| `POST /courses` with `academy_id`                              | `academies:create_course`                         |

## Who holds what

The academy policy (see [10](./10-resource-access.md)) grants, to an **active** member:

| `AcademyRole`       | Permissions on the academy                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `owner`             | every `academies:*` permission, `leave` excepted                                                  |
| `academy_moderator` | `read`, `read_members`, `remove_member`, `read_invitations`, `send_`/`cancel_invitation`, `leave` |
| `teacher`           | `read`, `read_members`, `leave`                                                                   |

Every active member also holds `academies:create_course` and `academies:read_courses`. A teacher's course list
holds only the courses they wrote.

An admin holds what their group holds, and `super_admin` everything except `leave`. `leave` is not in the
group catalog.

Some rules depend on the **target's** role, which the guard does not know. The service applies them, from the
caller's `AcademyRole` that the guard attached to the request:

- A moderator manages only `teacher` members and `teacher` invitations. Their invitation list holds only
  those.
- A teacher's member list holds only active teachers, whatever filters are sent.
- The owner is never removed (`ACADEMY_OWNER_CANNOT_LEAVE`).

A user's detail response has `academies: [{ id, name, logo, role }]`, active memberships only. It is `[]` for
none, and `null` when an admin without `academies:read` asks. `GET /users` takes `academy_id`, ignored without
that permission.

## Invitations

- The token is 32 random bytes, base64url, and only its SHA-256 is stored. Resending replaces it.
- The invited email is stored in lowercase. Accounts keep theirs as typed, so the two are always compared without
  case.
- **Lookup** returns the academy's id, name and logo, the email, the role, and `has_account`. The email is spelled
  as the account spells it when there is one, because login needs that. Any token that
  cannot be used is `400` `INVALID_INVITATION_TOKEN`. The page asks the API instead of decoding a token, so
  a cancelled invitation or an account created later is always seen.
- **Accept** checks that the caller's email is the invited one (`403` `INVITATION_FOR_ANOTHER_ACCOUNT`),
  then in one transaction claims the row while it is still pending, saves the membership and sets
  `users.confirmed`.
- **Joining**, by accepting or by registering, also cancels the academy's other `pending` rows of the same email in
  that transaction, expired ones included.
- Inviting an active member is `409` `ALREADY_ACADEMY_MEMBER`. A second pending one is `409`
  `INVITATION_ALREADY_PENDING`.
- **Staff emails.** For an admin or super admin's email, an owner or moderator gets the same response and
  row as usual, and the email is skipped. Resending checks again, so no flag is stored. The email is sent
  after the response, so timing does not tell either. An admin caller gets `400` `STAFF_CANNOT_JOIN_ACADEMY`.
  Accepting and registering refuse a staff account too.
- Resending and cancelling work on a pending invitation, expired or not. Any other one, or one the caller may not
  see, is `404` `INVITATION_NOT_FOUND`.
- Sending and resending share a limit of 10 per minute per caller. Lookup, accept and decline allow 30 per
  minute each per IP.
- Links go to the client app: `/<locale>/invitation?token=`. The email uses the sender's language.

## Deleting a user

An owner's account is refused with `409` `USER_OWNS_ACADEMY`. Otherwise the same transaction sets
`deleted_at` on the user and on their memberships. A re-created account keeps the user id (see
[01](./01-users.md)), so its old memberships stay ended.

Creating an academy and accepting an invitation lock the user's row in the same way as the deletion does, and are
refused once the account is deleted.

## Pages

| Page                                               | App    |
| -------------------------------------------------- | ------ |
| `/academies/new`, `/academies/[id]`, `/invitation` | client |
| `/academies`, `/academies/[id]`                    | admin  |

- The academy page has the tabs Overview, Members and Invitations, and both apps render the same components. A
  tab the caller has no permission for is hidden.
- Overview is read-only for everyone. "Edit academy" in the page header opens the form in a dialog
  (`components/edit-academy-button`), and shows only when the `AcademyAccess` has `canEdit`.
- The components are in `components/academy-tabs`. They never read a role: the page passes an `AcademyAccess`,
  which says what the caller may do. The client page derives it from the caller's `AcademyRole`, the admin page
  from the admin's permissions. An admin deals with both invitable roles.
- The admin app shows "Academies" in the menu, and the academy filter of the users table, only with
  `academies:read`. The filter searches the API and keeps only `academy_id` in the URL; it loads the academy to
  show its name after a reload.
- The admin's user page lists the user's academies, except for staff accounts and when the API returns `null`.
- The open tab, search, filters, page and page size are in the URL. Changing the tab clears the search and
  filters, and a tab the caller may not use opens the first one. A page
  past the last one opens the last.
- When a list or leaving is refused, the page loads the academy again. Someone who was removed or got another role
  while the page was open then sees the current state.
- `/register` keeps the choice in `?role=student|teacher|academy`. `?invitation_token=` shows "register and
  accept" instead, or goes to `/invitation` when someone is signed in.
- `/login`, `/register` and `/forgot-password` accept `redirect_to`: only a path inside the same app, anything else
  is ignored. The links between the pages keep it. The auth guard sets it to the path and query that needed the
  login; it gets them from a request header that the proxy sets, because a layout cannot read the URL.
- `/invitation` needs no session and sits outside the email confirmation gate. After accepting, it refreshes the
  tokens. `/invitation`, `/login`, `/register` and `/forgot-password` can carry the token in their URL, so they send no `Referer`.

## Courses and profit (024)

- `courses.academy_id` is the academy (a tenant later, see [07](./07-tenancy-and-courses.md)); `author_id` is the
  teacher, or null for a course made by staff. Teachers control content only. Price, publishing, closing and deletion
  belong to the owner and moderators.
- `academy_members.profit_share` is one whole percent per teacher, `null` until set. The system fee comes off first:
  `teacher = share × (price − system fee)`, and the academy keeps the rest. A course whose author has no
  share cannot be published.
- `PUT /academies/:academyId/members/:userId/profit-share` (`academies:set_profit_share`): the owner, an admin, and a
  moderator for teachers only. It also works for a member who left. A new value emails the member.
- A share is changed but never emptied, so a published course cannot lose it. Joining again keeps the earlier share,
  unless the invitation brings one.
- Staff see every share. A teacher sees only their own.
- An invitation of a teacher may carry a `profit_share`. Lookup shows it, joining sets it, and resending keeps it.
  An admin needs `academies:set_profit_share` to send one.
- The split will be snapshotted in each purchase, so changing a share affects future sales only.
- When a teacher leaves, their courses stay with the academy, they lose edit access there, and the share
  keeps applying to future sales until staff change it.
- Accepting a teacher will check the academy's size tier (023).

## Open

- Transferring ownership and deleting an academy.
- Downgrading to a smaller size tier while there are more teachers than it allows.
