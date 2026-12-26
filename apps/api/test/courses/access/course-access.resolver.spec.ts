import type { CoursesPrismaService } from '../../../src/courses/prisma/courses-prisma.service';
import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole } from '../../../src/iam/prisma/generated/enums';
import { CourseStatus } from '../../../src/courses/prisma/generated/client';
import type { AcademiesFacade } from '../../../src/iam/academies.facade';
import type {
  ResourceAccessService,
  ResourceDefinition,
} from '../../../src/iam/access/resource-access.service';
import { CourseAccessResolver } from '../../../src/courses/access/course-access.resolver';
import { courseRow } from '../../helpers/rows';

describe('CourseAccessResolver', () => {
  let course: { findFirst: jest.Mock };
  let academies: { findRoles: jest.Mock };
  let register: jest.Mock;
  let lecture: { findFirst: jest.Mock; findMany: jest.Mock };
  let ownedCourse: { findFirst: jest.Mock };
  let lectureCompletion: { findMany: jest.Mock; createMany: jest.Mock };
  let resolver: CourseAccessResolver;

  beforeEach(() => {
    course = { findFirst: jest.fn().mockResolvedValue(courseRow()) };
    academies = { findRoles: jest.fn().mockResolvedValue([]) };
    register = jest.fn();
    lecture = {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([
        { id: 'first', course_id: 'course-1', is_demo: false },
        { id: 'second', course_id: 'course-1', is_demo: false },
      ]),
    };
    ownedCourse = { findFirst: jest.fn().mockResolvedValue(null) };
    lectureCompletion = {
      findMany: jest.fn().mockResolvedValue([]),
      createMany: jest.fn(),
    };
    resolver = new CourseAccessResolver(
      {
        client: {
          course,
          lecture,
          ownedCourse,
          lectureCompletion,
        },
      } as unknown as CoursesPrismaService,
      academies as unknown as AcademiesFacade,
      { register } as unknown as ResourceAccessService,
    );
  });

  it.each([
    [undefined, { id: 'x' }],
    ['module', { modules: { some: { id: 'x' } } }],
    ['lecture', { lectures: { some: { id: 'x' } } }],
  ] as const)('finds a live course by the id of: %s', async (of, where) => {
    await resolver.resolve('x', 'user-1', of);

    expect(course.findFirst).toHaveBeenCalledWith({
      where: { ...where, deleted_at: null },
      omit: { introduction: true },
    });
  });

  it.each([
    [undefined, ErrorCode.COURSE_NOT_FOUND],
    ['module', ErrorCode.COURSE_MODULE_NOT_FOUND],
    ['lecture', ErrorCode.LECTURE_NOT_FOUND],
  ])('registers courses, and answers for an id of: %s', async (of, code) => {
    const [[name, definition]] = register.mock.calls as [
      ['courses', ResourceDefinition<'courses'>],
    ];

    expect(name).toBe('courses');
    expect(definition.notFound({ param: 'id', of } as never)).toBe(code);
    await expect(
      definition.resolve('course-1', 'user-1', { param: 'id' }),
    ).resolves.toMatchObject({ is_author: true });
  });

  it('knows the author, and asks for no membership without an academy', async () => {
    await expect(
      resolver.resolve('course-1', 'user-1', undefined),
    ).resolves.toEqual({
      course: courseRow(),
      is_author: true,
      role: null,
      is_preview: false,
      is_owned: false,
      is_locked: false,
    });
    expect(academies.findRoles).not.toHaveBeenCalled();
  });

  it('reads the active membership of the caller', async () => {
    course.findFirst.mockResolvedValue(courseRow({ academy_id: 'academy-1' }));
    academies.findRoles.mockResolvedValue([
      { academy_id: 'academy-1', role: AcademyRole.owner },
    ]);

    await expect(
      resolver.resolve('course-1', 'user-2', undefined),
    ).resolves.toMatchObject({ is_author: false, role: AcademyRole.owner });
    expect(academies.findRoles).toHaveBeenCalledWith('user-2', ['academy-1']);
  });

  it('returns null for an unknown course', async () => {
    course.findFirst.mockResolvedValue(null);

    await expect(
      resolver.resolve('x', 'user-1', undefined),
    ).resolves.toBeNull();
  });

  const published = courseRow({
    status: CourseStatus.published,
    academy_id: 'academy-1',
    author_id: null,
  });

  it('never takes a guest for the author or a member', async () => {
    course.findFirst.mockResolvedValue(published);

    await expect(
      resolver.resolve('course-1', null, undefined),
    ).resolves.toMatchObject({
      is_author: false,
      role: null,
      is_preview: true,
    });
    expect(academies.findRoles).not.toHaveBeenCalled();
  });

  it.each([
    ['a demo lecture', 'lecture', { id: 'x' }, true],
    ['another lecture', 'lecture', null, false],
    ['a module', 'module', { id: 'x' }, false],
  ] as const)(
    '%s of a published course: open %s',
    async (_, of, demo, open) => {
      course.findFirst.mockResolvedValue(published);
      lecture.findFirst.mockResolvedValue(demo);

      await expect(resolver.resolve('x', null, of)).resolves.toMatchObject({
        is_preview: open,
      });
    },
  );

  it.each([CourseStatus.draft, CourseStatus.closed])(
    'opens nothing of a %s course',
    async (status) => {
      course.findFirst.mockResolvedValue(courseRow({ status }));

      await expect(
        resolver.resolve('x', null, undefined),
      ).resolves.toMatchObject({ is_preview: false });
    },
  );

  it.each([
    ['the first lecture', 'first', false],
    ['one after a lecture not completed', 'second', true],
  ])('knows an owner, and whether %s is locked', async (_, id, is_locked) => {
    ownedCourse.findFirst.mockResolvedValue({ purchase_id: 'purchase-1' });

    await expect(
      resolver.resolve(id, 'user-2', 'lecture'),
    ).resolves.toMatchObject({ is_owned: true, is_locked });
    expect(ownedCourse.findFirst).toHaveBeenCalledWith({
      where: { course_id: 'course-1', user_id: 'user-2', revoked_at: null },
      select: { purchase_id: true },
    });
  });

  it('stores what the sequence opens', async () => {
    ownedCourse.findFirst.mockResolvedValue({ purchase_id: 'purchase-1' });

    await resolver.resolve('first', 'user-2', 'lecture');

    expect(lectureCompletion.createMany).toHaveBeenCalledWith({
      data: [{ user_id: 'user-2', course_id: 'course-1', lecture_id: 'first' }],
      skipDuplicates: true,
    });
  });

  it('asks a guest about no purchase', async () => {
    await resolver.resolve('course-1', null, undefined);

    expect(ownedCourse.findFirst).not.toHaveBeenCalled();
  });
});
