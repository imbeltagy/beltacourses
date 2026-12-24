import type { PrismaService } from '@repo/backend/prisma';
import { AcademyRole, CourseStatus } from '@repo/db';
import { CourseAccessResolver } from '../../../src/iam/access/course-access.resolver';
import { courseRow } from '../../helpers/rows';

describe('CourseAccessResolver', () => {
  let course: { findFirst: jest.Mock };
  let academyMember: { findFirst: jest.Mock };
  let lecture: { findFirst: jest.Mock };
  let resolver: CourseAccessResolver;

  beforeEach(() => {
    course = { findFirst: jest.fn().mockResolvedValue(courseRow()) };
    academyMember = { findFirst: jest.fn().mockResolvedValue(null) };
    lecture = { findFirst: jest.fn().mockResolvedValue(null) };
    resolver = new CourseAccessResolver({
      client: { course, academyMember, lecture },
    } as unknown as PrismaService);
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

  it('knows the author, and asks for no membership without an academy', async () => {
    await expect(
      resolver.resolve('course-1', 'user-1', undefined),
    ).resolves.toEqual({
      course: courseRow(),
      is_author: true,
      role: null,
      is_preview: false,
    });
    expect(academyMember.findFirst).not.toHaveBeenCalled();
  });

  it('reads the active membership of the caller', async () => {
    course.findFirst.mockResolvedValue(courseRow({ academy_id: 'academy-1' }));
    academyMember.findFirst.mockResolvedValue({ role: AcademyRole.owner });

    await expect(
      resolver.resolve('course-1', 'user-2', undefined),
    ).resolves.toMatchObject({ is_author: false, role: AcademyRole.owner });
    expect(academyMember.findFirst).toHaveBeenCalledWith({
      where: { academy_id: 'academy-1', user_id: 'user-2', deleted_at: null },
      select: { role: true },
    });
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
    expect(academyMember.findFirst).not.toHaveBeenCalled();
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
});
