import { AcademyRole, Role } from '@repo/db';
import type { CourseAccess } from '../../../src/iam/access/access.types';
import {
  coursePolicy,
  heldCoursePermissions,
} from '../../../src/iam/access/course.policy';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { courseRow } from '../../helpers/rows';

const WATCH = ['courses:read', 'courses:read_content'];
const WRITE = [...WATCH, 'courses:update'];
const ALL = [
  ...WRITE,
  'courses:set_price',
  'courses:publish',
  'courses:close',
  'courses:delete',
];

const access = (
  academy_id: string | null,
  is_author: boolean,
  role: AcademyRole | null,
  is_preview = false,
): CourseAccess => ({
  course: courseRow({ academy_id }),
  is_author,
  role,
  is_preview,
});

describe('coursePolicy', () => {
  it.each([
    ['the writer of their own course', access(null, true, null), ALL],
    ['another teacher', access(null, false, null), []],
    ['a writer in the academy', access('a', true, AcademyRole.teacher), WRITE],
    ['a writer who left the academy', access('a', true, null), WATCH],
    ['another teacher in it', access('a', false, AcademyRole.teacher), []],
    ['its owner', access('a', false, AcademyRole.owner), ALL],
    ['its moderator', access('a', false, AcademyRole.academy_moderator), ALL],
    [
      'a writer who became its moderator',
      access('a', true, AcademyRole.academy_moderator),
      ALL,
    ],
    ['anyone else', access('a', false, null), []],
    [
      'anyone, for what is open',
      access('a', false, null, true),
      ['courses:read_content'],
    ],
    [
      'its owner, open or not',
      access('a', false, AcademyRole.owner, true),
      ALL,
    ],
  ])('gives %s what they may do', (_, input, expected) => {
    expect(coursePolicy(input)).toEqual(expected);
  });
});

describe('heldCoursePermissions', () => {
  const user = (role: Role, permissions: string[] = []) =>
    ({ role, permissions }) as RequestUser;

  it('is what the policy grants a client', () => {
    expect(
      heldCoursePermissions(
        access('a', true, AcademyRole.teacher),
        user(Role.teacher),
      ),
    ).toEqual(WRITE);
  });

  it('is what the group of an admin holds, wildcard spelled out', () => {
    const none = access('a', false, null);

    expect(
      heldCoursePermissions(none, user(Role.admin, ['courses:read'])),
    ).toEqual(['courses:read']);
    expect(
      heldCoursePermissions(none, user(Role.admin, ['courses:*'])),
    ).toEqual(ALL);
    expect(heldCoursePermissions(none, user(Role.super_admin))).toEqual(ALL);
  });

  it('leaves out what anyone may watch', () => {
    expect(
      heldCoursePermissions(
        access(null, false, null, true),
        user(Role.student),
      ),
    ).toEqual([]);
  });
});
