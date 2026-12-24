import { AcademyRole } from '@repo/db';
import {
  PERMISSIONS,
  type Permission,
} from '../constants/permissions.constants';
import type { RequestUser } from '../types/auth.types';
import { hasGlobalPermission } from '../utils/permissions.util';
import type { CourseAccess } from './access.types';

const WATCH = [PERMISSIONS.COURSES_READ, PERMISSIONS.COURSES_READ_CONTENT];

const WRITE = [...WATCH, PERMISSIONS.COURSES_UPDATE];

const ALL = [
  ...WRITE,
  PERMISSIONS.COURSES_SET_PRICE,
  PERMISSIONS.COURSES_PUBLISH,
  PERMISSIONS.COURSES_CLOSE,
  PERMISSIONS.COURSES_DELETE,
];

export function coursePolicy({
  course,
  is_author,
  role,
}: {
  course: Pick<CourseAccess['course'], 'academy_id'>;
} & Pick<CourseAccess, 'is_author' | 'role'>): readonly Permission[] {
  if (role === AcademyRole.owner || role === AcademyRole.academy_moderator) {
    return ALL;
  }
  if (!is_author) return [];
  if (!course.academy_id) return ALL;
  return role === AcademyRole.teacher ? WRITE : WATCH;
}

/** What the caller may do with the course, for the page to hide the rest. */
export function heldCoursePermissions(
  access: CourseAccess,
  user: RequestUser,
): Permission[] {
  const granted = coursePolicy(access);
  return ALL.filter(
    (permission) =>
      granted.includes(permission) || hasGlobalPermission(user, permission),
  );
}
