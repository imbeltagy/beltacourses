Clients and moderators set, reset and change their password the same way.

### Forgot password

- They ask for a reset with their email and receive an email with a link that lasts **30 minutes**.
- An unknown email gets the same response as a known one, so the form never reveals who has an account.
- One account gets at most one "forgot password" email per minute.

### First password

- A user created by staff receives a link to set their first password. It lasts **6 hours**.
- If it expires, they ask for a new one from "Forgot password?". That link lasts 30 minutes.

### The link

- It works once. A newer link cancels the older one.
- A link that expired, was used or was replaced says so and offers to request a new one.
- If the browser is signed in to another account, the user chooses: log out and continue, or go to the
  home page and leave the link unused.

### Change password

A signed-in user can change their password by giving the current one.

### Rules for all three

- A password is 8 to 72 characters and must differ from the current one.
- The user is signed in after success.
- Using an emailed link also confirms the email (036). Changing the password does not.
- "Log out from other sessions" is checked by default. Checked, every other session of the user ends.
  Unchecked, they stay signed in. The first password does not offer the choice, because a new account
  has no other session.
