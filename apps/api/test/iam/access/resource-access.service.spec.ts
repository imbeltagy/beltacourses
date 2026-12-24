import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole, Role } from '@repo/db';
import type { AcademyAccessResolver } from '../../../src/iam/access/academy-access.resolver';
import type { CourseAccessResolver } from '../../../src/iam/access/course-access.resolver';
import { ResourceAccessService } from '../../../src/iam/access/resource-access.service';
import type { RoutePermission } from '../../../src/iam/constants/permissions.constants';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { errorWith } from '../../helpers/error-with';

const ACADEMY_ID = '7f0d8a52-6a0e-4b8f-9d0e-0a4b8f3c2d11';

const caller = (role: Role, permissions: string[] = []) =>
  ({ id: 'user-1', role, permissions }) as RequestUser;

describe('ResourceAccessService', () => {
  let resolve: jest.Mock;
  let resolveCourse: jest.Mock;
  let service: ResourceAccessService;

  const authorize = (
    user: RequestUser,
    required: RoutePermission[],
    params: Record<string, unknown> = { academyId: ACADEMY_ID },
  ) =>
    service.authorize({
      access: { academies: { param: 'academyId' } },
      required,
      params,
      body: undefined,
      user,
    });

  beforeEach(() => {
    resolve = jest.fn().mockResolvedValue({
      academy: { id: ACADEMY_ID },
      role: null,
    });
    resolveCourse = jest.fn();
    service = new ResourceAccessService(
      {
        resolve,
      } as unknown as AcademyAccessResolver,
      { resolve: resolveCourse } as unknown as CourseAccessResolver,
    );
  });

  it('loads nothing for a route without `access`', async () => {
    await expect(
      service.authorize({
        access: {},
        required: ['users:read'],
        params: {},
        body: undefined,
        user: caller(Role.admin),
      }),
    ).resolves.toEqual({});
    expect(resolve).not.toHaveBeenCalled();
  });

  it('returns the loaded resource when the policy grants every permission', async () => {
    const access = { academy: { id: ACADEMY_ID }, role: AcademyRole.owner };
    resolve.mockResolvedValue(access);

    await expect(
      authorize(caller(Role.student), ['academies:read', 'academies:update']),
    ).resolves.toEqual({ academies: access });
  });

  it('refuses when one of the permissions is missing', async () => {
    resolve.mockResolvedValue({ academy: {}, role: AcademyRole.teacher });

    await expect(
      authorize(caller(Role.teacher), ['academies:read', 'academies:update']),
    ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
  });

  it('refuses a client who is not a member', async () => {
    await expect(
      authorize(caller(Role.student), ['academies:read']),
    ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
  });

  it.each([
    ['super_admin', caller(Role.super_admin)],
    ['an admin with the permission', caller(Role.admin, ['academies:read'])],
    ['an admin with the wildcard', caller(Role.admin, ['academies:*'])],
  ])('passes %s', async (_, user) => {
    await expect(authorize(user, ['academies:read'])).resolves.toHaveProperty(
      'academies',
    );
  });

  it.each([
    ['super_admin', caller(Role.super_admin)],
    ['an admin with the wildcard', caller(Role.admin, ['academies:*'])],
  ])('never lets %s leave', async (_, user) => {
    await expect(authorize(user, ['academies:leave'])).rejects.toThrow(
      errorWith(ErrorCode.FORBIDDEN),
    );
  });

  it('answers not found for an unknown id, even to super_admin', async () => {
    resolve.mockResolvedValue(null);

    await expect(
      authorize(caller(Role.super_admin), ['academies:read']),
    ).rejects.toThrow(errorWith(ErrorCode.ACADEMY_NOT_FOUND));
  });

  it('answers not found for a malformed id without a query', async () => {
    await expect(
      authorize(caller(Role.super_admin), ['academies:read'], {
        academyId: 'not-a-uuid\0',
      }),
    ).rejects.toThrow(errorWith(ErrorCode.ACADEMY_NOT_FOUND));
    expect(resolve).not.toHaveBeenCalled();
  });

  it('throws a plain Error when the route has no such param', async () => {
    const result = authorize(caller(Role.student), ['academies:read'], {});

    await expect(result).rejects.toThrow(/no "academyId" path param/);
    await expect(result).rejects.not.toHaveProperty('error');
  });

  it('throws a plain Error when no permission is about the resource', async () => {
    await expect(
      authorize(caller(Role.super_admin), ['users:read']),
    ).rejects.toThrow(/no permission to check/);
  });

  describe('with an optional id in the body', () => {
    const create = (user: RequestUser, body: unknown) =>
      service.authorize({
        access: {
          academies: { body: 'academy_id', otherwise: Role.teacher },
        },
        required: ['academies:create_course'],
        params: {},
        body,
        user,
      });

    it.each([undefined, {}, { academy_id: null }, []])(
      'loads nothing for a teacher who sends %j',
      async (body) => {
        await expect(create(caller(Role.teacher), body)).resolves.toEqual({
          academies: null,
        });
        expect(resolve).not.toHaveBeenCalled();
      },
    );

    it.each([Role.student, Role.academy_moderator, Role.super_admin])(
      'refuses the main role %s without an id',
      async (role) => {
        await expect(create(caller(role), {})).rejects.toThrow(
          errorWith(ErrorCode.FORBIDDEN),
        );
      },
    );

    it('checks the academy when there is an id, whatever the main role', async () => {
      const access = { academy: { id: ACADEMY_ID }, role: AcademyRole.teacher };
      resolve.mockResolvedValue(access);

      await expect(
        create(caller(Role.student), { academy_id: ACADEMY_ID }),
      ).resolves.toEqual({ academies: access });
    });

    it.each([Role.teacher, Role.super_admin])(
      'refuses a %s who is not a member of the academy',
      async (role) => {
        await expect(
          create(caller(role), { academy_id: ACADEMY_ID }),
        ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
      },
    );

    it.each(['', 'nope', 7, [ACADEMY_ID], { id: ACADEMY_ID }])(
      'answers not found for the malformed id %j, without a query',
      async (academy_id) => {
        await expect(
          create(caller(Role.teacher), { academy_id }),
        ).rejects.toThrow(errorWith(ErrorCode.ACADEMY_NOT_FOUND));
        expect(resolve).not.toHaveBeenCalled();
      },
    );
  });

  describe('with a course named by what it holds', () => {
    const update = (of?: 'module' | 'lecture') =>
      service.authorize({
        access: { courses: { param: 'id', of } },
        required: ['courses:update'],
        params: { id: ACADEMY_ID },
        body: undefined,
        user: caller(Role.teacher),
      });

    it('asks for the course of the lecture', async () => {
      const access = { course: { academy_id: null }, is_author: true };
      resolveCourse.mockResolvedValue(access);

      await expect(update('lecture')).resolves.toEqual({ courses: access });
      expect(resolveCourse).toHaveBeenCalledWith(
        ACADEMY_ID,
        'user-1',
        'lecture',
      );
    });

    it.each([
      [undefined, ErrorCode.COURSE_NOT_FOUND],
      ['module', ErrorCode.COURSE_MODULE_NOT_FOUND],
      ['lecture', ErrorCode.LECTURE_NOT_FOUND],
    ] as const)('says which one is missing: %s', async (of, error) => {
      resolveCourse.mockResolvedValue(null);

      await expect(update(of)).rejects.toThrow(errorWith(error));
    });
  });
});
