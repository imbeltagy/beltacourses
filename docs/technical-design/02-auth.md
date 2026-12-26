# Authentication and authorization

- **Implements:** `003-authN`, `004-authZ`, `032-password-reset`
- **Status:** Implemented

The first half says what the system does and why. The second half is the mechanics behind it.

## Two account tiers

|                 | Clients                             | Moderators               |
| --------------- | ----------------------------------- | ------------------------ |
| Roles           | student, teacher, academy moderator | admin, super admin       |
| Who             | the public                          | staff                    |
| Sign in at      | the public app                      | a separate staff sign-in |
| Remote sign-out | yes, instant                        | yes, instant             |

Different risk profiles: a compromised student account is a nuisance, a compromised admin account
can touch everyone's data. Staff get a shorter leash. Both sign-in flows return the
identical "invalid email or password" for a wrong password _and_ for using the wrong flow — the public app never reveals that an address belongs to staff.

## Staying signed in

A short-lived credential proves identity on every request; a longer-lived one silently gets a new
pair without a password. Invisible in normal use — refreshed automatically. Each refresh credential
works once: using it returns a new one.

|                                                  | Clients | Moderators |
| ------------------------------------------------ | ------- | ---------- |
| Short-lived, refreshed automatically             | 30 min  | 5 min      |
| Total lifetime before a real sign-in is required | 7 days  | 10 hours   |
| Remote "sign out everywhere"                     | instant | instant    |

## Authorization: roles, permissions, groups

- **Roles** set hard boundaries — a student can never reach staff routes, period.
- **Permissions** are fine-grained grants within the staff panel (e.g. "view user accounts"), not
  one all-or-nothing admin switch. Can also be broad on purpose (e.g. "everything about accounts").
- **Super admin** — unrestricted, and the only role that can manage permission groups.
- **Admin** — access equals whatever their assigned **permission group** grants. No group (or a
  removed one) = no permissions. Fails safe.
- **Permission group** — a named, reusable bundle of permissions, created and assigned by super
  admins only. An admin can view groups and the permission catalog, but not edit either — letting
  admins edit their own group would let them grant themselves full access.

Changing an admin's group, or the permissions of their group, signs them out everywhere
immediately, so a revoked permission can't keep being used for the rest of a live session.

## Rate limiting

Sign-in, the three password endpoints, both sign-up endpoints and the email check are each limited to 5
attempts per minute per caller, and credential refresh to 30; every other request uses the platform's normal, higher limit. The web
apps sign in on the caller's behalf, so they forward the caller's address, and the API believes it
only from the hosts in `TRUST_PROXY`.

## Accepted trade-offs

- **Every authenticated request reads the session from Redis**, for clients and moderators alike. It
  costs a round trip, and it makes a remote sign-out immediate for everyone.
- **Moderator permissions are a snapshot.** The session stores role, group and permissions at
  sign-in and at every refresh, so a permission check needs no database read. Every change that
  could alter them revokes the affected sessions, which is what keeps the snapshot honest.
- **A stolen refresh token is detected late.** Rotation is single-use, so whoever refreshes second
  is rejected and the loser gets a `401` — but the real user is signed out only when they next
  refresh, and the thief holds a working pair until then.

---

# Mechanics

## Endpoints

- `POST /auth/login` for clients, `POST /auth/moderators/login` for staff. Each rejects the other's
  roles with the same generic `401`. Both return `{ access_token, refresh_token, token_type,
expires_in, refresh_expires_in }`.
- `POST /auth/refresh` rotates: it returns a new access **and** refresh token on the same session
  id, with the same response shape as login. It `401`s (`UNAUTHORIZED`) on a bad
  signature, wrong token type, expiry, a missing session, a user that does not match the session, a
  hash mismatch, a lost rotation race, or a soft-deleted user (whose session it also removes).
- `POST /auth/logout` deletes the caller's own session, for clients and moderators alike. Other
  sessions of the same user are untouched.
- `POST /auth/forgot-password`, `POST /auth/reset-password` and `POST /auth/change-password`: see
  [Passwords](#passwords).
- `POST /auth/register/academy` signs up an academy moderator together with an academy, and
  `POST /auth/check-email` answers `204`, or `409` `EMAIL_ALREADY_EXISTS`. See
  [08-academies.md](./08-academies.md#registration).
- `DELETE /users/:id/group` (`super_admin`) unassigns an admin's group, next to the existing
  `PUT /users/:id/group`.

## Tokens

- JWT access + refresh via `@nestjs/jwt`, signed with **separate secrets** (`ACCESS_TOKEN_SECRET`,
  `REFRESH_TOKEN_SECRET`). `TokensUtil` (`apps/api/src/iam/utils/tokens.util.ts`) is the only code
  that signs. It verifies access tokens with `AccessTokenVerifier` of `@repo/backend/auth`.
- Header `alg` is pinned to `HS256` on sign and verify; any other algorithm is rejected. Header `typ`
  is `at+jwt` for access and `rt+jwt` for refresh, and verify rejects a mismatch, so one cannot be
  used as the other. No `kid`: there is one key per token kind.
- Access claims: `sub`, `sid`, `role`, `email`, `name`, `email_confirmed`, `iss`, `aud`, `iat`, `exp`.
  Refresh claims: `sid`, `userId`, `jti`, `iss`, `aud`, `iat`, `exp`. The refresh `jti` is a random UUID per token:
  without it two refreshes in the same second would sign identical tokens (same hash), which would
  defeat single-use rotation.
- `aud` is the `API_DOMAIN` env. `iss` is `${API_DOMAIN}/auth/login` for clients and
  `${API_DOMAIN}/auth/moderators/login` for moderators. Both are computed in the `TokensUtil`
  constructor, which throws one error naming every missing env, never at import time.
- Verification checks signature, `alg`, `typ`, `aud` and that `iss` is one of the two. The guard
  additionally requires the role to match the issuer: a moderator role only under the moderators
  issuer, a client role only under the clients issuer.
- Lifetimes as in the table above.

## Sessions

- Every sign-in, client or moderator, creates a session with a random `sid`, carried in both tokens.
- `session:{sid}` in Redis holds JSON `{ userId, role, groupId, permissions, hashedRefreshToken }`
  with a TTL equal to the refresh lifetime. `users-sessions:{userId}` is a Redis set of that user's
  `sid`s with the same TTL, so all of a user's sessions can be found and deleted.
- `hashedRefreshToken` is an HMAC-SHA256 (`REFRESH_TOKEN_HASH_SECRET`), base64url. The raw refresh
  token is never stored.
- Create is one `MULTI` (`SET EX`, `SADD`, `EXPIRE`); remove is `DEL` plus `SREM`; remove-all reads
  the set and deletes each key and then the set.
- Rotation is a Lua compare-and-swap in `SessionRepository.rotate`: it overwrites the session only if
  the stored hash still equals the one the caller presented, and resets the TTL. Of two concurrent
  refreshes with the same token exactly one wins; the other gets `false` and a `401`.
- Refresh reloads the user from the database and the group's permissions from the database, then
  writes role, `groupId` and permissions into the rotated session. That is how a snapshot gets
  corrected between revocations.
- Logout deletes one session. Revocation (below) deletes all sessions of a user.

## Passwords

One set of endpoints serves clients and moderators. The issuer and lifetimes of the returned tokens
follow the user's role, as in login.

| Endpoint                     | Body                                                    | Success                   |
| ---------------------------- | ------------------------------------------------------- | ------------------------- |
| `POST /auth/forgot-password` | `email`                                                 | always `204`              |
| `POST /auth/reset-password`  | `token`, `new_password`, `logout_other_sessions`        | `200`, same body as login |
| `POST /auth/change-password` | `old_password`, `new_password`, `logout_other_sessions` | `200`, same body as login |

- **Forgot** answers before the lookup, Redis and email work finishes, so timing does not reveal who
  has an account. A failure is logged, never returned. A second request for the same account within a
  minute is skipped silently, tracked by `password-reset-cooldown:{userId}` in Redis with a 60 second
  TTL. The account-created email does not start that minute.
- **Forgot and reset** are public, but like every public route they answer `401` `SESSION_EXPIRED` when
  the request carries a valid access token whose session is gone. Callers send no `Authorization`
  header to them.
- **Change** needs a signed-in user, any role. It always replaces the calling session with a new one.
  It also deletes `password-reset:{userId}`, so a reset link emailed earlier cannot override the new
  password.
- `logout_other_sessions: true` removes every session of the user before the new one is created;
  `false` leaves the others alone.
- A user with no password (`hashed_password` is `null`) gets `INVALID_CREDENTIALS` at login, like a
  wrong password.
- Errors, all `400`: `INVALID_RESET_TOKEN`, `INCORRECT_PASSWORD` (wrong old password; a `401` would make
  the web apps refresh and replay the request) and `PASSWORD_UNCHANGED` (not checked when no password
  is set).

### Reset token

- A JWT, `HS256`, header `typ` `rpt+jwt`, signed with its own `RESET_PASSWORD_TOKEN_SECRET`. Claims:
  `sub`, `email`, `jti`, `iss`, `aud`, `iat`, `exp`. It cannot be used as an access or refresh token.
- `password-reset:{userId}` in Redis holds the latest `jti`, with a TTL equal to the token's lifetime
  (30 minutes, or 6 hours for a new account). So a newer link cancels the older one.
  Deleting a user also deletes the key: re-creating the email keeps the user id, and the old link would
  work again.
- Every failure (forged, expired, wrong `typ`, replaced, used, deleted user) is `INVALID_RESET_TOKEN`.
- Order: verify the JWT, load the user, check the `jti`, check that the password differs, hash, then
  compare-and-delete the `jti` atomically. Only then update the password and the sessions. A rejected
  password therefore does not use up the link, and of two parallel submits exactly one wins.
- A successful reset also confirms the user's email, in the same write as the password. See
  [11-email-confirmation.md](./11-email-confirmation.md).

### Races

- Reset and change write the new hash only while the row still holds the hash they checked and the
  user is not deleted. Otherwise reset answers `INVALID_RESET_TOKEN` and change `INCORRECT_PASSWORD`,
  so a request holding the old password cannot undo a reset that finished first.
- Login reads the user again after the slow password check and answers `INVALID_CREDENTIALS` if the
  hash changed, so an old password cannot open a session after a reset ended the others.

### Link

`<frontend>/<locale>/reset-password?token=<jwt>`, plus `&first_password=true` when the user has no
password, which only changes the page's wording. `<frontend>` is the admin app for moderators and the
client app for everyone else. The page decodes the token to show its state; only the API verifies it.

### Pages

`/forgot-password` and `/reset-password` are the same pages in both web apps. `/reset-password` picks what
to show in this order:

1. No token: the change password form when signed in, otherwise a redirect to `/login`.
2. The token is unreadable or expired, or the API answered `INVALID_RESET_TOKEN`: "This link no longer
   works", with a button that requests a new link.
3. Signed in with an email other than the token's: log out and continue, or go to the home page.
4. Otherwise: the new password form.

- Expiry is checked in the browser, after hydration. A session the API no longer accepts counts as signed
  out. With no session cookie the page does not ask who is signed in: the `401` would reload it forever.
- If the API cannot say who is signed in (unreachable, `429`, `5xx`), both forms stay hidden and the page
  shows the error. A reset submitted then could end another account's session without a warning.
- Reset and change go through same-origin route handlers, which set the cookies. Reset ends the session
  the browser had, after the API succeeds. Change forwards the caller's `Authorization` header, so an
  expired access token is refreshed and the request replayed.
- `/reset-password` sends no `Referer`, because its URL holds the token.

## Authorization internals

- One global `AuthGuard` (`APP_GUARD`, provided by `IamModule`) does authentication and authorization.
  Every route declares its access with `@Auth()`; there are no separate roles or permissions guards
  or decorators.
- `@Auth()` takes one options object: `public`, `roles`, `permissions`, `access`,
  `ignore_email_confirmation`.
  `{ public: true }` lets a request with a missing or invalid token through with `request.user` set to
  `null`; it cannot carry any of the other options.
  `{ public: false }` means any authenticated user with a confirmed email. `@Auth({})` is a type error. It also adds the
  bearer-auth and `401`/`403` Swagger documentation unless the route is public.
- `access` moves the check of a resource's permissions from global to one resource, so clients can pass too.
  See [10-resource-access.md](./10-resource-access.md).
- `ignore_email_confirmation` lets unconfirmed users in: `true` for every main role, or a list of roles.
  [11-email-confirmation.md](./11-email-confirmation.md#enforcement) lists the routes that use it.
- A route with no `@Auth()` metadata throws a plain error, so a forgotten decorator is a `500` wiring
  failure, never an open route. Login, all three register endpoints, check-email, refresh,
  forgot-password, reset-password, confirm-email, the invitation lookup and health are `{ public: true }`.
- Order of decisions: no bearer token → `UNAUTHORIZED` `401`; verification fails (signature,
  `alg`, `typ`, `iss`, `aud`, role/issuer mismatch) → `UNAUTHORIZED` `401`; role not in the
  required roles, or a client on a route that requires a global permission → `FORBIDDEN` `403`; no live
  session for `sid` → `SESSION_EXPIRED` `401`; an admin without the required global permissions → `FORBIDDEN`
  `403`; an unconfirmed email on a route that does not ignore it → `EMAIL_NOT_CONFIRMED` `403`; then each
  resource in `access`: malformed or unknown id → `404`, a permission not held on it → `FORBIDDEN` `403`.
- The session check applies to every role, so ending a session takes effect on the next request.
- An admin must hold every required permission in the session snapshot, else `403`;
  `super_admin` bypasses the permission check.
- `request.user` is `{ id, email, emailConfirmed, name, role, sid, groupId, permissions }`; for clients
  `groupId` is `null` and `permissions` is `[]`. `@CurrentUser()` returns it, or `null` on a public route.
- `GET /users/me` also returns `permissions`, taken from the session, so the admin app knows what to show. It is
  empty for clients and for `super_admin`, whose role stands for everything. No other user response has it.
  The admin app checks them with `hasPermission`, directly or through `useCan`, which honours `resource:*` as
  the guard does. Hiding something is only a convenience: the API decides.
- Permissions are `resource:action` strings with per-segment `*` wildcards (Apache Shiro
  convention), from a hardcoded catalog covering `users`, `groups` and `academies`. Matching lives in
  `hasAllPermissions`.
- `GET /groups/permissions` returns each catalog entry as `{ permission, depends_on }`. `depends_on` only
  helps the group form; `POST` and `PATCH /groups` do not enforce it. The form follows it through all levels
  (`components/group-form/permission-selection.ts`). `resource:*` and the single permissions of a resource replace
  each other, and `resource:*` satisfies every dependency on that resource.
- The admin's user page saves the group and the profile from one dialog, with two requests. The group goes first,
  because only a super admin may change it: when it is refused, nothing is saved. A part that did not change is not sent.
  Everyone else sees the group on the page, but not in the dialog.
- The user and group pages hide the buttons the admin cannot use: `users:update`, `users:delete`, and super admin for
  groups.
- An admin belongs to at most one group; their effective permissions are exactly the group's.
  Deleting a group is permanent: its permissions cascade and its admins are left with no group, so
  they hold no permissions.
- Group **writes** and **membership changes** (`PUT` and `DELETE /users/:id/group`) are
  `super_admin`-only; group **reads** accept `groups:read`, which an admin UI needs to render the
  catalog.

## Code layout and orchestration

Auth, users and groups live together in `apps/api/src/iam/`. What the upload service needs too is in
`@repo/backend/auth`: checking an access token (`AccessTokenVerifier`) and reading a session (`SessionReader`). Only
the API signs tokens and writes sessions. Each app has its own guard over these, so the upload service also needs
`ACCESS_TOKEN_SECRET`, `API_DOMAIN` and the same Redis.

```
controllers (auth, users, groups)  →  IamFacade  →  AuthService, SessionService,
                                                    PasswordService, PasswordResetService,
                                                    EmailConfirmationService,
                                                    UserService, GroupsService,
                                                    AccountEmailsService
AuthService     →  TokensUtil, PasswordService, SessionService
SessionService  →  SessionRepository  →  Redis
PasswordResetService  →  TokensUtil, PasswordResetRepository  →  Redis
EmailConfirmationService  →  EmailConfirmationRepository  →  Redis
UserService     →  UserRepository, StorageFacade
GroupsService   →  GroupsRepository
```

- Controllers inject only `IamFacade`, even for pass-through CRUD.
- Sub-services never inject each other. `IamFacade` holds every rule that crosses them: loading
  permissions at login and refresh, revoking sessions, sending the account emails. The modules for
  auth, user and groups export only their services; `IamModule` provides the facade, the three
  controllers and the global guard, and exports only the facade. Registering from an academy invitation calls it.
- The account-created, reset-password and verify-email emails are sent from the facade by `AccountEmailsService`
  (`apps/api/src/email/`), which also builds the link. A failure is logged and swallowed; it never
  fails the request.

## Revocation

The facade calls `SessionService.removeAllForUser` for every affected user when:

- an admin is assigned a group, or unassigned from one;
- a group's permissions change (the user ids are read first), or a group is deleted (the user ids
  are read before the delete, because the foreign key then sets `group_id` to null);
- a user is soft-deleted;
- a user's role is changed by staff;
- a password is reset or changed with `logout_other_sessions: true`.

Deploy note: the session keys and the token claims changed, so every session that existed before the
rollout is invalidated once.

## Glossary

- **Client** — student, teacher, or academy moderator.
- **Moderator** — admin or super admin.
- **Session** — the server-side record, one per sign-in, that makes a sign-in revocable.
- **Permission** — one specific grant of access.
- **Permission group** — a bundle of permissions assigned to an admin; their access, exactly.
