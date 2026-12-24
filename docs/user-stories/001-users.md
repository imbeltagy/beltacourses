## Users types

- Moderators \[ admin, super admin \]
- clients \[ student, teacher, academy moderator \]

## User creation

### Super admin

Created directly from database with seed file

### Admin

Only created by super admin. Receives an email to set a password, see [First password](#first-password).

### Student, Teacher, Academy Moderator

Regular sign up and choose one of the three roles

- The academy owner or a moderator invites already existing teachers, or people without an account, to join the academy. Only the owner invites moderators.

### First password

- Staff who create an account never choose its password. The account starts without one, and the new
  user gets an email with a link to set it.
- Until the password is set, nobody can sign in to the account.
- The account is created even if the email fails. An expired or lost link is replaced from
  "Forgot password?", see [032](./032-password-reset.md).

### Re-using a deleted account's email

The email of a deleted account can be used again. The new account keeps nothing from the old one's
profile, password or permission group.
