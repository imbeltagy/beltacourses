import { AcademyRole } from '../../iam/prisma/generated/enums';
import {
  PERMISSIONS,
  type Permission,
} from '../../iam/constants/permissions.constants';
import type { RequestUser } from '../../iam/types/auth.types';
import { hasGlobalPermission } from '../../iam/utils/permissions.util';
import type { CourseAccess } from './course-access.types';

const WATCH = [PERMISSIONS.COURSES_READ, PERMISSIONS.COURSES_READ_CONTENT];

const WRITE = [...WATCH, PERMISSIONS.COURSES_UPDATE];

const ALL = [
  ...WRITE,
  PERMISSIONS.COURSES_SET_PRICE,
  PERMISSIONS.COURSES_PUBLISH,
  PERMISSIONS.COURSES_CLOSE,
  PERMISSIONS.COURSES_DELETE,
];

type PolicyInput = {
  course: Pick<CourseAccess['course'], 'academy_id'>;
} & Pick<
  CourseAccess,
  'is_author' | 'role' | 'is_preview' | 'is_owned' | 'is_locked'
>;

export function coursePolicy(access: PolicyInput): readonly Permission[] {
  return [
    ...new Set([
      ...heldAsMember(access),
      ...heldAsOwner(access),
      ...(access.is_preview ? [PERMISSIONS.COURSES_READ_CONTENT] : []),
    ]),
  ];
}

/** What buying the course gives. A lecture that is still locked gives no content. */
function heldAsOwner({ is_owned, is_locked }: PolicyInput): Permission[] {
  if (!is_owned) return [];
  return is_locked
    ? [PERMISSIONS.COURSES_READ]
    : [PERMISSIONS.COURSES_READ, PERMISSIONS.COURSES_READ_CONTENT];
}

function heldAsMember({
  course,
  is_author,
  role,
}: PolicyInput): readonly Permission[] {
  if (role === AcademyRole.owner || role === AcademyRole.academy_moderator) {
    return ALL;
  }
  if (!is_author) return [];
  if (!course.academy_id) return ALL;
  return role === AcademyRole.teacher ? WRITE : WATCH;
}

/**
 * What the caller may do with the course, for the page to hide the rest. What anyone may
 * watch is left out.
 */
export function heldCoursePermissions(
  access: PolicyInput,
  user: RequestUser,
): Permission[] {
  const granted = heldAsMember(access);
  return ALL.filter(
    (permission) =>
      granted.includes(permission) || hasGlobalPermission(user, permission),
  );
}
