# Resource access

- **Implements:** `004-authZ`, and the access rules of `022-academy-accounts`, `024-academy-course-workflow`,
  `035-academy-staff`
- **Status:** Implemented for academies and courses. Ids come from path params, and from a body field for
  `POST /courses`. Query ids are not needed yet.
- **Builds on:** [02-auth.md](./02-auth.md), [07-tenancy-and-courses.md](./07-tenancy-and-courses.md),
  [08-academies.md](./08-academies.md)

Access is checked in `@Auth()`: the route declares the permissions it needs and which resources they apply
to, and the guard decides. Controllers and services hold no access checks. By the time a service runs, the caller is
already allowed. Built in-house, no authorization library.

## Implementation

In `apps/api/src/iam/access/`, and `apps/api/src/courses/access/` for courses:

- `access.types.ts`: `AccessResources`, the loaded shape of every resource `access` can name.
- `resource-access.service.ts`: reads the ids, resolves, asks the policy, and adds the global grants. The guard
  calls it last, after the session, the global permissions and the email confirmation.
- `academy-access.resolver.ts` and `academy.policy.ts`: the academies pair. The resolver returns
  `{ academy, role }`, where `role` is the caller's `AcademyRole`, or `null` for someone who is not an active
  member.

- `course-access.resolver.ts` and `course.policy.ts`: the courses pair, owned by the courses module.

The guard depends only on the service. The module that owns a resource registers its resolver, policy and not-found
error code with `ResourceAccessService.register`, from a constructor, so `iam` reads no other module's tables. To add
a resource, add its type to `AccessResources` and register it.

## The annotation

`@Auth()` gains one option, `access`, next to `permissions`. It maps each resource to where its id is in
the request: a path param, a query param or a body field.

```ts
@Auth({
  permissions: ['lecture:update'],
  access: { lecture: { param: 'lectureId' } },
})
@Patch('lectures/:lectureId')
```

Permissions keep the `resource:action` shape. A required permission whose resource is listed in `access`
is checked **on that resource**. One whose resource is not listed is global, checked as today (an admin's
group, or `super_admin`).

## How the guard decides

For each resource in `access`:

1. Read its id from the param, query or body.
2. Load it with a **resolver**: the resource plus the fields its policy needs.
3. Ask its **policy** which permissions this user holds on it.

Add the user's global grants: the whole catalog for `super_admin`, the group's strings for an admin. A
permission outside the catalog, such as `academies:leave`, comes only from a policy, so a wildcard never grants
it. Every
required permission must be held, or the request is refused.

So the policy never answers "which role is this?". It answers "what may this user do with this lecture?",
and the route only names what it needs.

## Example: a lecture

The lecture policy grants, per user:

| Who                                           | Granted on the lecture                             |
| --------------------------------------------- | -------------------------------------------------- |
| Anyone, if it is a preview of a public course | `lecture:read`                                     |
| A student who bought the course               | `lecture:read`                                     |
| The course's author, membership `active`      | `lecture:read`, `lecture:update`, `lecture:delete` |
| Owner or moderator of the course's academy    | `lecture:read`, `lecture:update`, `lecture:delete` |
| An admin                                      | Whatever their group holds, e.g. `lecture:read`    |
| `super_admin`                                 | Everything                                         |

Routes:

```ts
// Watch a lecture: buyer, author, academy staff, or an admin with lecture:read.
@Auth({
  permissions: ['lecture:read'],
  access: { lecture: { param: 'lectureId' } },
})
@Get('lectures/:lectureId')

// Edit it: the author while active, or academy staff. A buyer holds only lecture:read, so is refused.
@Auth({
  permissions: ['lecture:update'],
  access: { lecture: { param: 'lectureId' } },
})
@Patch('lectures/:lectureId')

// Copy a lecture into another course: two resources, one id from the body.
// Needs read on the source lecture and update on the target course.
@Auth({
  permissions: ['lecture:read', 'course:update'],
  access: {
    lecture: { param: 'lectureId' },
    course: { body: 'target_course_id' },
  },
})
@Post('lectures/:lectureId/copy')

// Send an invitation: the academy policy grants it to the owner and moderators.
@Auth({
  permissions: ['academies:send_invitation'],
  access: { academies: { param: 'academyId' } },
})
@Post('academies/:academyId/invitations')

// Existing staff-panel route, unchanged: no access entry, so users:create is global.
@Auth({ permissions: ['users:create'] })
@Post('users')
```

## Rules

- **One resolver and one policy per resource type.** The policy is a pure function,
  `(resource) => Permission[]`, unit-tested without Nest or a database.
- **The loaded resource is attached to the request**, read in the controller with a param decorator
  (e.g. `@AccessResource('lecture')`), so the service does not fetch it again.
- **Body and query ids are untrusted.** Guards run before pipes, so the value has not been validated yet.
  A malformed id resolves to not found.
- An id that is malformed or unknown is `NOT_FOUND`, with the resource's own code (`ACADEMY_NOT_FOUND`).
  A resource the user holds no permission on is `FORBIDDEN`.
- A required permission whose resource is neither in `access` nor in the global catalog is a wiring bug.
  The guard throws a server error, as it does for a route with no `@Auth()` (a public route must say
  `@Auth({ public: true })`). So does an `access` entry with no permission about it, or a param the route does not
  have.
- Only some permissions can be put in an admin group (e.g. `lecture:read` for content review): those in the
  catalog. `POST/PATCH /groups` accepts only those. The others are in `MEMBER_PERMISSIONS`.

## Nested resources

A course holds modules, and a module holds lectures. Access is decided **at the course**; a module or
lecture inherits it.

- `lectures` and `modules` store `course_id` (indexed) next to their parent id, so finding the course is
  one lookup with no joins. Lectures never move between courses, so the copy cannot drift.
- The lecture resolver loads the lecture's own fields (e.g. `is_preview`) and the course fields the policy
  needs (`tenant_id`, `author_id`, `status`), with the author's membership and the user's purchase.
- **Routes stay flat**: `GET /lectures/:lectureId`, not
  `/courses/:courseId/modules/:moduleId/lectures/:lectureId`. A nested URL would check access on
  `courseId` while the service still has to confirm the lecture belongs to that course. Forgetting that
  lets anyone with one course read any lecture by swapping ids. The flat route always takes the course from
  the lecture itself.
- A list scoped to a parent (`GET /courses/:courseId/lectures`) checks the parent once, then filters by
  `course_id`.

## Courses

Courses follow this design. Two details differ from the lecture example above:

- Permissions are plural like the others: `courses:read_content`, `courses:update`. A lecture and a module have no
  permissions of their own. The route names the lecture, and the policy answers with the permissions on its course.
- The writer keeps `courses:read_content` after leaving the academy, and loses `courses:update`.

- A module or lecture route names its course: `access: { courses: { param: 'lectureId', of: 'lecture' } }`. The
  not-found code follows `of`.
- A body id that may be left out names the main role that may act without it:
  `access: { academies: { body: 'academy_id', otherwise: Role.teacher } }`. A body id that is not a UUID answers
  as an unknown one.

The table of who holds what is in [13](./13-courses.md).

- For an owner of a bought course the resolver also reads the owned list and, for a lecture, the completions, and the
  policy leaves out the content of a locked lecture.

## Guests

A route with `public: true` and `access` on a course is open to whoever the policy lets in without a user:

```ts
@Auth({
  public: true,
  permissions: 'courses:read_content',
  access: { courses: { param: 'lectureId', of: 'lecture' } },
})
```

The guard first asks the policy for a guest, without reading the token. If that is not enough, the route behaves like
a private one: `401` without a token, then the session, the confirmed email and the policy for that user. The resolver
marks `is_preview` for a published course when the route names the course (its intro video) or a demo lecture.

## Central access control (open)

Not decided. As the rules grow and services split, no service should know who the caller is or hold rules of its
own. It should only ask whether the action is allowed.

Proposal, to discuss:

- One access module owns every policy and answers `can(user, action, resource)` and, for lists,
  `scope(user, action, resourceType)`.
- Each module supplies facts about its own data (writer, academy, status), never a decision.
- Another service asks over HTTP with its app token ([12](./12-services-and-modules.md)).
- Rules that are the same for everyone, such as "no return to draft after a purchase", stay in the services.
- The rules on the target's role, now in the academies services, move into the policies.
- Alternative: a permission server such as OpenFGA, which stores relations and answers both questions. It costs one
  more service to run and relations to keep in step.

## Open

- Whether a refused read returns `NOT_FOUND` instead of `FORBIDDEN`, so it does not reveal the resource
  exists.
- Lists across parents (e.g. "every course I can edit"): the guard has no single resource to check there,
  so the repository filters by the user's memberships.
- Where purchases are read from once finance is its own service
  ([09-finance-service.md](./09-finance-service.md)).
