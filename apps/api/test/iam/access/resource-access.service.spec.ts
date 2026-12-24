import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole, Role } from '@repo/db';
import type { AcademyAccessResolver } from '../../../src/iam/access/academy-access.resolver';
import { ResourceAccessService } from '../../../src/iam/access/resource-access.service';
import type { RoutePermission } from '../../../src/iam/constants/permissions.constants';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { errorWith } from '../../helpers/error-with';

const ACADEMY_ID = '7f0d8a52-6a0e-4b8f-9d0e-0a4b8f3c2d11';

const caller = (role: Role, permissions: string[] = []) =>
  ({ id: 'user-1', role, permissions }) as RequestUser;

describe('ResourceAccessService', () => {
  let resolve: jest.Mock;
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
      user,
    });

  beforeEach(() => {
    resolve = jest.fn().mockResolvedValue({
      academy: { id: ACADEMY_ID },
      role: null,
    });
    service = new ResourceAccessService({
      resolve,
    } as unknown as AcademyAccessResolver);
  });

  it('loads nothing for a route without `access`', async () => {
    await expect(
      service.authorize({
        access: {},
        required: ['users:read'],
        params: {},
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
});
