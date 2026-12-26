import { AcademyRole, Role } from '../../../src/iam/prisma/generated/enums';
import type { CourseAccess } from '../../../src/courses/access/course-access.types';
import {
  coursePolicy,
  heldCoursePermissions,
} from '../../../src/courses/access/course.policy';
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
  is_owned: false,
  is_locked: false,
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

describe('coursePolicy for the owner of a bought course', () => {
  const bought = { ...access(null, false, null), is_owned: true };

  it('lets them read it and watch it', () => {
    expect(coursePolicy(bought)).toEqual(WATCH);
  });

  it('keeps the content of a locked lecture, unless it is a demo', () => {
    const locked = { ...bought, is_locked: true };

    expect(coursePolicy(locked)).toEqual(['courses:read']);
    expect(coursePolicy({ ...locked, is_preview: true })).toEqual(WATCH);
  });

  it('adds nothing to what the writer holds, and no action for the page', () => {
    const writer = { ...access(null, true, null), is_owned: true };

    expect(coursePolicy(writer)).toEqual(ALL);
    expect(
      heldCoursePermissions(bought, {
        role: Role.student,
        permissions: [],
      } as unknown as RequestUser),
    ).toEqual([]);
  });
});
