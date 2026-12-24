# Email service

- **Implements:** `006-email-service`
- **Status:** Implemented — a queue-backed SMTP replacement is proposed in [04-smtp-service.md](./04-smtp-service.md)

## Shape

`EmailService` in `@repo/backend/email`: `send(template, { to, locale, variables })`.

- Transport: nodemailer over Gmail (`NODEMAILER_USER`, `NODEMAILER_PASS`, `NODEMAILER_SENDER_EMAIL`).
- Templates: React Email in `@repo/frontend-emails`, rendered to `dist/<locale>/<name>.html` and `.txt`
  at build time, so every email carries a plain-text part. Nothing is rendered at request time.
- At send time `{{variable}}` placeholders are filled and **HTML-escaped**.
- Locale: `Accept-Language` through `@EmailLocaleParam()`; `en` and `ar` (rtl), unknown or missing → `en`.

## Development log

When `NODE_ENV` is exactly `development`, `EmailService` logs each email's template, recipient and
variables before it sends. The email is still sent. Variables can hold password links, so any other
value, or none, logs nothing. The API's `dev` script sets it.

## Staying out of spam

Gmail judges the content as well as the sender. A reset email looks like phishing by nature, so:

- Every email has a plain-text part and a `BeltaCourses` sender name.
- `Message-ID` is left to nodemailer; do not build one by hand.
- Links and the logo must use a public `https` address. In development they point to `localhost`, so a
  reset email can still land in spam.
- Production needs a sender on our own domain with SPF, DKIM and DMARC, not a personal Gmail address.
  [04-smtp-service.md](./04-smtp-service.md) covers this.

## Failure policy

A send failure is logged and swallowed by the caller path: the triggering request (e.g. `POST /users`)
never fails because mail did. There is no retry or queue yet; a queue is the next step if delivery
guarantees become a requirement.

## Wired and waiting

Wired:

- `account-created`: a staff-created account, with a link to set the password that lasts 6 hours.
- `reset-password`: a forgotten password, with a link that lasts 30 minutes.
- `verify-email`: a sign-up, or a user who asks for it again, with a link that lasts 24 hours.
- `academy-invitation`: an invitation to join an academy, in the inviter's language, with a link that lasts 7
  days. It greets nobody by name, because the person may have no account.
- `academy-member-removed` and `academy-member-left`: sent to the person whose membership ended, in the
  language of the request. They hold no link.

The first two links are described in [02-auth.md](./02-auth.md#passwords), the third in
[11-email-confirmation.md](./11-email-confirmation.md), the invitation in [08-academies.md](./08-academies.md).
The `login-notification` template exists, waiting
for its endpoint.
