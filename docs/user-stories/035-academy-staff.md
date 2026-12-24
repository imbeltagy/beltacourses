A person has one role in each academy: **owner**, **moderator** or **teacher**. It is separate from their
main role (001): a student can moderate one academy, teach in a second and own a third.

Admins and super admins can never join an academy.

## Who can do what

| Action                                              | Owner | Moderator     | Teacher       | Admin           |
| --------------------------------------------------- | ----- | ------------- | ------------- | --------------- |
| See the academy                                     | yes   | yes           | yes           | with permission |
| Edit the academy                                    | yes   | no            | no            | with permission |
| See members                                         | yes   | yes           | teachers only | with permission |
| Invite or remove teachers                           | yes   | yes           | no            | with permission |
| Invite or remove moderators                         | yes   | no            | no            | with permission |
| See, resend or cancel invitations                   | yes   | teachers only | no            | with permission |
| Leave                                               | no    | yes           | yes           | —               |
| Plan, billing and academy wallet withdrawal (later) | yes   | no            | no            | —               |

- An academy has exactly one owner, who cannot be invited, removed or replaced.
- Teachers see only the current teachers: name, image, email and joining date. They never see moderators,
  invitations, people who left, or another teacher's profit.
- Everything here needs a confirmed email (036), except answering an invitation.
- Admins cannot create or delete an academy.

## Invitations

- A person is invited by email as a **teacher** or a **moderator**. They learn about it only from the email.
- An invitation lasts **7 days** and works once. An academy can have one pending invitation per email and
  role. Resending sends a new link and the old one stops working. A pending or expired invitation can be cancelled.
  Resending a cancelled one opens the invitation form with its email and role, and sends a new invitation.
- The page behind the link always names the academy. Then it depends on who opens it:
  1. Signed in with another account: they are told so, and can log out and continue, or go home.
  2. Not signed in, and the email has an account: they log in and come back to the invitation.
  3. Not signed in, and the email has no account: they register and accept in one step. The email is fixed
     and the main role is the invited one.
  4. Signed in with the invited account: they see their name, their email and the academy, and accept or
     decline.
- A link that expired, was cancelled, replaced or already answered says that it no longer works.
- Accepting confirms the email.
- Joining an academy cancels its other pending invitations for the same email, so a member who is removed
  later cannot come back with an old link.
- A current member cannot be invited again. To change someone's role, remove them and invite them again.
- An owner or moderator who invites a staff member's email sees a normal invitation, but nothing is sent
  and it simply expires. This way nobody can find out which emails belong to staff. An admin gets a clear
  error instead.

## Leaving and removal

- Members can leave and staff of the academy can remove them. Both ask for confirmation, and both email the
  person concerned.
- The academy and admins still see who left and when. The person no longer sees the academy.
- Deleting an account ends its memberships in the same way.
- A person who left can be invited again. They get the role of the new invitation, and their earlier
  leaving date is not kept.

## Profit share (later)

An invitation may show a proposed profit share. See 024.
