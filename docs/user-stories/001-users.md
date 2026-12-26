## Users types

- Moderators \[ admin, super admin \]
- clients \[ student, teacher, academy moderator \]

## User creation

### Super admin

Created directly from database with seed file

### Admin

Only created by super admin. Receives an email to set a password, see [First password](#first-password).

### Student, Teacher, Academy Moderator

At sign-up a person chooses one of three options: **student**, **teacher** or **academy**.

- Nothing is chosen at first. The form appears after the choice, and going back returns to it. Coming back
  to a different option empties the form.
- **Academy** has two steps: the account, then the academy with all its fields (022). An email that is
  already used is reported at the end of the first step, and the person is told to log in instead. Nothing
  is saved until the last step. The new account's main role is academy moderator.
- Every sign-up form has an optional image for the person, next to the name, email and password.
- A person can also register from an academy invitation (035). The email and role are then fixed by the
  invitation.

Everyone logs in the same way, whatever their role.

### Main role and academy role

- The **main role** belongs to the account. The **academy role** (owner, moderator or teacher) belongs to
  one person in one academy. See [035](./035-academy-staff.md).
- Joining, leaving or creating an academy never changes the main role.
- An academy moderator can turn their account into a **student** or **teacher** account, once. They fill in
  their profile and choose the role, then confirm a warning that it cannot be undone. They keep their
  academies. No other role can change this way.

### Profile

- Everyone in the client app has a profile page with their name, email, role, joining date, bio, gender and date of
  birth. It is read-only, and "Edit profile" opens the form in a dialog. The email cannot be changed.
- Staff see a user and a permission group the same way: read-only, with an edit dialog for a user and a side
  panel for a group. The dialog of an admin's
  account also holds the permission group.

### First password

- Staff who create an account never choose its password. The account starts without one, and the new
  user gets an email with a link to set it.
- Until the password is set, nobody can sign in to the account.
- The account is created even if the email fails. An expired or lost link is replaced from
  "Forgot password?", see [032](./032-password-reset.md).

### Re-using a deleted account's email

The email of a deleted account can be used again. The new account keeps nothing from the old one's
profile, password or permission group.

### Deleting an account

The published courses the person sells alone (no academy) are closed (034): buyers keep access, nobody can buy any
more. Drafts are left as they are, and courses of an academy are not touched.
