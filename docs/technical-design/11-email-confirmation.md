# Email confirmation

- **Implements:** `036-email-confirmation`
- **Status:** Implemented
- **Builds on:** [02-auth.md](./02-auth.md), [03-email-service.md](./03-email-service.md)

## State

`users.confirmed` is the source of truth. It is never accepted from a request: `POST /users` and
`PATCH /users/:id` have no such field. It becomes `true` when a confirmation link is used, when
`POST /auth/reset-password` succeeds, and when an invitation is accepted. Responses still return it.

## Endpoints

| Endpoint                         | Access                   | Body    | Success |
| -------------------------------- | ------------------------ | ------- | ------- |
| `POST /auth/confirm-email`       | public                   | `token` | `204`   |
| `POST /auth/resend-confirmation` | signed in, any main role | —       | `204`   |

- Confirm works without a session. A bad token is `400` `INVALID_CONFIRMATION_TOKEN`.
- Resend answers `409` `EMAIL_ALREADY_SENT` within a minute of the previous email. For a confirmed user it
  sends nothing and still answers `204`.
- `POST /auth/register` sends the email after the account is saved. A failed email never fails sign-up.

## Token

- 32 random bytes, base64url. Only its SHA-256 is kept, in Redis:
  `email-confirmation:{hash}` holds `{ userId, email }` for 24 hours.
- Using it changes nothing but `confirmed`, so it stays valid until it expires. A repeated request, such as
  a double click, succeeds again. A newer link does not cancel an older one.
- It is refused if the user is deleted or their email differs from the stored one.
- `email-confirmation-cooldown:{userId}` in Redis, 60 seconds, limits how often it is sent. It is
  cleared when the email could not be sent, so the user can ask again at once.
- It is opaque rather than a JWT, so it needs no signing secret, and the page has nothing to decode.

## Enforcement

- The access token carries `email_confirmed`. `request.user` gets `emailConfirmed`.
- `AuthGuard` refuses an unconfirmed user with `403` `EMAIL_NOT_CONFIRMED` on every route that is not
  public. A route opts out with `ignore_email_confirmation` in `@Auth()`: `true` for everyone, or a list of
  main roles.

| Route                                                                          | `ignore_email_confirmation` |
| ------------------------------------------------------------------------------ | --------------------------- |
| `GET /users/me`, `POST /auth/logout`, `change-password`, `resend-confirmation` | `true`                      |
| `POST /invitations/accept`, `POST /invitations/decline`                        | `true`                      |
| `PATCH /users/me`                                                              | `[student, teacher]`        |
| Later: browse courses                                                          | `[student, teacher]`        |
| Later: draft and edit own course                                               | `[teacher]`                 |
| Every other route, and later course purchase and course publish                | not set                     |

- A token without the claim, issued before this shipped, counts as unconfirmed until it is refreshed.
- The claim is a snapshot. Confirming does not touch live sessions; each browser gets a new token when it
  refreshes. The web apps do that whenever `GET /users/me` says confirmed while the token says otherwise.

## Pages

- `/<locale>/confirm-email?token=` in both apps. The link points to the admin app for admins and super
  admins, otherwise to the client app. It shows a loading state, sends the token without the session's
  access token, then shows success or "this link no longer works". It sends no `Referer`. Any other failure,
  such as no connection, `429` or `5xx`, offers to try again. The page never looks at the session: its other
  action goes to the home page, where the guard and the gate decide what to show.
- The alert sits in both apps' signed-in layout, above the main content. Closing it writes a flag for that
  user to `sessionStorage`. The full page replaces the whole layout, header included, for the other roles. It
  only sends the email or, away from the home page, loads the home page again.
- When a resend answers `EMAIL_ALREADY_SENT`, the alert says that an email was already sent and keeps only its close
  button. The full page changes its text and keeps the send button. A `429` is the
  general rate limit, and shows an error toast.
- `layout/email-confirmation-gate` decides from the token's claims when they are enough, so a confirmed user
  waits for nothing. Otherwise it keeps the page unmounted until `GET /users/me` answers, so no other
  request runs.
- The client app's home page is open to guests. `layout/main-layout` renders the gate and the alert only when a
  session cookie exists, so a guest never asks who is signed in.
- While the user is unconfirmed, coming back to the tab loads `GET /users/me` again. This picks up a
  confirmation made in another tab or browser.

## Existing accounts

There is no migration. Staff accounts that are unconfirmed when this ships see the full page once and
confirm from there.
