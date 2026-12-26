## Access Level

### Super Admins

Have access to anything including: **_Create User_**

### Clients (Students, Teachers, Academy Moderators)

Have access to limited resources and actions statically defined by the API.

### Admins

If have the right permissions will have access to any resource/action

## Permissions

Permissions is statically defined in the API.

Each **Admin** is assigned to a **Group** that is holding set of **Permissions**.

An **Admin** with no group can handle nothing.

Only **Super Admins** can assign an **Admin** to a **Group** or remove them from it.

When a **Group's** set of **Permissions** get updated all linked **Admins'** sessions will be ended

When a **Group** is deleted all linked **Admins'** sessions will be ended

When an **Admin** changes the linked group, or is removed from it, their sessions will be ended

### Permissions that depend on others

A permission can depend on another one: updating users makes no sense without seeing them. When a group is
edited, choosing a permission also chooses what it depends on, and removing one also removes what depends on
it. This only helps the person editing the group. It does not change what the API allows.

- Full access to a resource (`academies:*`) already includes its other permissions, so the two replace each other:
  choosing full access removes the other permissions of that resource, and choosing one of them removes full access.
- Each resource has its own checkbox. It is empty when nothing is chosen, shows a dash when some permissions or
  full access are chosen, and is checked when every permission except full access is chosen. Pressing it goes from
  empty to full access, then to every single permission, then back to empty.
- Opening a group never changes it. If a permission misses something it depends on, it stays that way until
  someone changes a related choice.

### Academies

- Seeing an academy's members or invitations depends on seeing academies.
- Removing a member depends on seeing members. Sending or cancelling an invitation depends on seeing
  invitations.
- Each action on the academy pages is shown only to an admin who holds its permission.
- An admin who cannot see academies does not see a user's academies either, and filtering users by academy
  has no effect.

## Routes

Every route says who may use it. A route that says nothing is never open by accident: it fails
instead. A route anyone may call, such as signing in, must say so explicitly.
