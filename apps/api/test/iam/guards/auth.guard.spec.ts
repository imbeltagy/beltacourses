import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AcademyRole, Role } from '../../../src/iam/prisma/generated/client';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { SessionService } from '../../../src/iam/modules/auth/session.service';
import type { TokensUtil } from '../../../src/iam/utils/tokens.util';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type { AcademyAccessResolver } from '../../../src/iam/access/academy-access.resolver';
import { ResourceAccessService } from '../../../src/iam/access/resource-access.service';
import { AuthGuard } from '../../../src/iam/guards/auth.guard';
import type { AccessClaims } from '../../../src/iam/types/token.types';
import type { AuthOptions } from '../../../src/iam/types/auth.types';
import type { Session } from '../../../src/iam/types/session.types';
import { courseDefinition } from '../../helpers/course-access';
import { errorWith } from '../../helpers/error-with';

class Controller {
  route() {}
}

type FakeRequest = {
  headers: { authorization?: string };
  params: Record<string, string>;
  body?: unknown;
  user?: unknown;
  access?: unknown;
};

function contextFor(
  header?: string,
  params: Record<string, string> = {},
): {
  context: ExecutionContext;
  request: FakeRequest;
} {
  const request: FakeRequest = { headers: { authorization: header }, params };
  const context = {
    getHandler: () => Controller.prototype.route,
    getClass: () => Controller,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

const claims = (
  role: Role,
  over: Partial<AccessClaims> = {},
): AccessClaims => ({
  sub: 'user-1',
  sid: 'sid-1',
  role,
  email: 'u@example.com',
  name: 'U',
  email_confirmed: true,
  iss: 'iss',
  aud: 'aud',
  iat: 0,
  exp: 0,
  ...over,
});

const session = (over: Partial<Session> = {}): Session => ({
  userId: 'user-1',
  role: Role.admin,
  groupId: 'group-1',
  permissions: ['users:read'],
  hashedRefreshToken: 'h',
  ...over,
});

describe('AuthGuard', () => {
  let options: AuthOptions | undefined;
  let tokens: { verifyAccess: jest.Mock };
  let sessions: { get: jest.Mock };
  let resolver: { resolve: jest.Mock };
  let guard: AuthGuard;

  beforeEach(() => {
    resolver = { resolve: jest.fn() };
    options = { public: false };
    tokens = { verifyAccess: jest.fn() };
    sessions = { get: jest.fn() };
    const reflector = {
      getAllAndOverride: jest.fn((key: string) =>
        key === AUTH_OPTIONS_KEY ? options : undefined,
      ),
    } as unknown as Reflector;
    const resourceAccess = new ResourceAccessService(
      resolver as unknown as AcademyAccessResolver,
    );
    resourceAccess.register('courses', courseDefinition(resolver.resolve));
    guard = new AuthGuard(
      reflector,
      tokens as unknown as TokensUtil,
      sessions as unknown as SessionService,
      resourceAccess,
    );
  });

  it('throws a plain Error when @Auth metadata is missing', async () => {
    options = undefined;
    const { context } = contextFor('Bearer t');

    const promise = guard.canActivate(context);

    await expect(promise).rejects.toThrow(/Missing @Auth\(\)/);
    await expect(promise).rejects.not.toHaveProperty('error');
  });

  it('lets a public route through with user null when the token is invalid', async () => {
    options = { public: true };
    tokens.verifyAccess.mockImplementation(() => {
      throw new AppException(ErrorCode.UNAUTHORIZED);
    });
    const { context, request } = contextFor('Bearer garbage');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toBeNull();
  });

  it('401s SESSION_EXPIRED on a public route when the token is valid but its session is gone', async () => {
    options = { public: true };
    tokens.verifyAccess.mockReturnValue(claims(Role.student));
    sessions.get.mockResolvedValue(null);

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).rejects.toThrow(errorWith(ErrorCode.SESSION_EXPIRED));
  });

  it('rejects a missing or non-Bearer header', async () => {
    await expect(guard.canActivate(contextFor().context)).rejects.toThrow(
      errorWith(ErrorCode.UNAUTHORIZED),
    );
    await expect(
      guard.canActivate(contextFor('Basic abc').context),
    ).rejects.toThrow(errorWith(ErrorCode.UNAUTHORIZED));
  });

  it('propagates the error from verification', async () => {
    tokens.verifyAccess.mockImplementation(() => {
      throw new AppException(ErrorCode.UNAUTHORIZED);
    });

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).rejects.toThrow(errorWith(ErrorCode.UNAUTHORIZED));
  });

  it('403s when the role is not allowed, before touching Redis', async () => {
    options = { roles: [Role.admin, Role.super_admin] };
    tokens.verifyAccess.mockReturnValue(claims(Role.student));

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
    expect(sessions.get).not.toHaveBeenCalled();
  });

  it('passes a client with a live session and empty permissions', async () => {
    tokens.verifyAccess.mockReturnValue(claims(Role.student));
    sessions.get.mockResolvedValue(
      session({ role: Role.student, groupId: null, permissions: [] }),
    );
    const { context, request } = contextFor('Bearer t');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(sessions.get).toHaveBeenCalledWith('sid-1');
    expect(request.user).toEqual({
      id: 'user-1',
      email: 'u@example.com',
      emailConfirmed: true,
      name: 'U',
      role: Role.student,
      sid: 'sid-1',
      groupId: null,
      permissions: [],
    });
  });

  it('403s a client on a permissions-only route', async () => {
    options = { permissions: 'users:read' };
    tokens.verifyAccess.mockReturnValue(claims(Role.teacher));

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
  });

  it.each([Role.student, Role.admin])(
    '401s SESSION_EXPIRED when a %s has no session',
    async (role) => {
      tokens.verifyAccess.mockReturnValue(claims(role));
      sessions.get.mockResolvedValue(null);

      await expect(
        guard.canActivate(contextFor('Bearer t').context),
      ).rejects.toThrow(errorWith(ErrorCode.SESSION_EXPIRED));
      expect(sessions.get).toHaveBeenCalledWith('sid-1');
    },
  );

  it('401s SESSION_EXPIRED when the session belongs to another user', async () => {
    tokens.verifyAccess.mockReturnValue(claims(Role.admin));
    sessions.get.mockResolvedValue(session({ userId: 'someone-else' }));

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).rejects.toThrow(errorWith(ErrorCode.SESSION_EXPIRED));
  });

  it('passes an admin holding the permissions and fills groupId/permissions from the session', async () => {
    options = { permissions: 'users:read' };
    tokens.verifyAccess.mockReturnValue(claims(Role.admin));
    sessions.get.mockResolvedValue(session());
    const { context, request } = contextFor('Bearer t');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toMatchObject({
      role: Role.admin,
      groupId: 'group-1',
      permissions: ['users:read'],
    });
  });

  it('403s an admin missing a required permission', async () => {
    options = { permissions: ['users:read', 'users:delete'] };
    tokens.verifyAccess.mockReturnValue(claims(Role.admin));
    sessions.get.mockResolvedValue(session());

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
  });

  it('honours wildcard permissions from the session', async () => {
    options = { permissions: 'users:delete' };
    tokens.verifyAccess.mockReturnValue(claims(Role.admin));
    sessions.get.mockResolvedValue(session({ permissions: ['users:*'] }));

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).resolves.toBe(true);
  });

  it('lets an admin with no group through a route that needs no permissions', async () => {
    options = { roles: Role.admin };
    tokens.verifyAccess.mockReturnValue(claims(Role.admin));
    sessions.get.mockResolvedValue(session({ groupId: null, permissions: [] }));

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).resolves.toBe(true);
  });

  describe('with an unconfirmed email', () => {
    const activateAs = (role: Role, over: Partial<AccessClaims> = {}) => {
      tokens.verifyAccess.mockReturnValue(
        claims(role, { email_confirmed: false, ...over }),
      );
      sessions.get.mockResolvedValue(
        session({ role, groupId: null, permissions: [] }),
      );
      const { context, request } = contextFor('Bearer t');
      return { activated: guard.canActivate(context), request };
    };

    it.each(Object.values(Role))(
      '403s a %s EMAIL_NOT_CONFIRMED by default',
      async (role) => {
        await expect(activateAs(role).activated).rejects.toThrow(
          errorWith(ErrorCode.EMAIL_NOT_CONFIRMED),
        );
      },
    );

    it('treats a token without the claim as unconfirmed', async () => {
      await expect(
        activateAs(Role.student, { email_confirmed: undefined }).activated,
      ).rejects.toThrow(errorWith(ErrorCode.EMAIL_NOT_CONFIRMED));
    });

    it.each(Object.values(Role))(
      'passes a %s when the route ignores confirmation',
      async (role) => {
        options = { public: false, ignore_email_confirmation: true };

        const { activated, request } = activateAs(role);

        await expect(activated).resolves.toBe(true);
        expect(request.user).toMatchObject({ emailConfirmed: false });
      },
    );

    it('passes only the roles the route lists', async () => {
      options = {
        public: false,
        ignore_email_confirmation: [Role.student, Role.teacher],
      };

      await expect(activateAs(Role.teacher).activated).resolves.toBe(true);
      await expect(
        activateAs(Role.academy_moderator).activated,
      ).rejects.toThrow(errorWith(ErrorCode.EMAIL_NOT_CONFIRMED));
    });

    it('passes on a public route', async () => {
      options = { public: true };

      await expect(activateAs(Role.student).activated).resolves.toBe(true);
    });

    it('still answers FORBIDDEN for a role the route refuses', async () => {
      options = { roles: Role.admin };

      await expect(activateAs(Role.student).activated).rejects.toThrow(
        errorWith(ErrorCode.FORBIDDEN),
      );
    });
  });

  it('lets super_admin bypass permissions', async () => {
    options = {
      roles: [Role.admin, Role.super_admin],
      permissions: 'users:delete',
    };
    tokens.verifyAccess.mockReturnValue(claims(Role.super_admin));
    sessions.get.mockResolvedValue(
      session({ role: Role.super_admin, groupId: null, permissions: [] }),
    );

    await expect(
      guard.canActivate(contextFor('Bearer t').context),
    ).resolves.toBe(true);
  });

  describe('with `access`', () => {
    const academyId = '7f0d8a52-6a0e-4b8f-9d0e-0a4b8f3c2d11';

    const activateAs = (
      role: Role,
      permissions: string[] = [],
      over: Partial<AccessClaims> = {},
    ) => {
      tokens.verifyAccess.mockReturnValue(claims(role, over));
      sessions.get.mockResolvedValue(session({ role, permissions }));
      const { context, request } = contextFor('Bearer t', { academyId });
      return { activated: guard.canActivate(context), request };
    };

    const member = (role: AcademyRole | null) => {
      const access = { academy: { id: academyId }, role };
      resolver.resolve.mockResolvedValue(access);
      return access;
    };

    beforeEach(() => {
      options = {
        permissions: 'academies:update',
        access: { academies: { param: 'academyId' } },
      };
    });

    it('passes a client their membership allows and attaches the resource', async () => {
      const access = member(AcademyRole.owner);

      const { activated, request } = activateAs(Role.student);

      await expect(activated).resolves.toBe(true);
      expect(resolver.resolve).toHaveBeenCalledWith(academyId, 'user-1');
      expect(request.access).toEqual({ academies: access });
      expect(request.user).toMatchObject({ id: 'user-1' });
    });

    it('reads an id from the body', async () => {
      options = {
        permissions: 'academies:create_course',
        access: {
          academies: { body: 'academy_id', otherwise: Role.teacher },
        },
      };
      const access = member(AcademyRole.teacher);
      tokens.verifyAccess.mockReturnValue(claims(Role.student));
      sessions.get.mockResolvedValue(session({ role: Role.student }));
      const { context, request } = contextFor('Bearer t');
      request.body = { academy_id: academyId };

      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.access).toEqual({ academies: access });
    });

    it('403s a member whose role does not grant the permission', async () => {
      member(AcademyRole.teacher);

      await expect(activateAs(Role.teacher).activated).rejects.toThrow(
        errorWith(ErrorCode.FORBIDDEN),
      );
    });

    it('passes an admin whose group holds the permission', async () => {
      member(null);

      await expect(
        activateAs(Role.admin, ['academies:update']).activated,
      ).resolves.toBe(true);
    });

    it('403s an admin without the permission', async () => {
      member(null);

      await expect(
        activateAs(Role.admin, ['academies:read']).activated,
      ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
    });

    it('404s an academy that does not exist', async () => {
      resolver.resolve.mockResolvedValue(null);

      await expect(activateAs(Role.super_admin).activated).rejects.toThrow(
        errorWith(ErrorCode.ACADEMY_NOT_FOUND),
      );
    });

    it('refuses an unconfirmed member before loading the academy', async () => {
      const { activated } = activateAs(Role.student, [], {
        email_confirmed: false,
      });

      await expect(activated).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_NOT_CONFIRMED),
      );
      expect(resolver.resolve).not.toHaveBeenCalled();
    });

    it('checks a permission of another resource globally', async () => {
      options = {
        permissions: ['academies:update', 'users:read'],
        access: { academies: { param: 'academyId' } },
      };
      member(AcademyRole.owner);

      await expect(activateAs(Role.student).activated).rejects.toThrow(
        errorWith(ErrorCode.FORBIDDEN),
      );
      expect(resolver.resolve).not.toHaveBeenCalled();
    });

    it('throws a plain Error for a member permission without `access`', async () => {
      options = { permissions: 'academies:leave' };

      const { activated } = activateAs(Role.student);

      await expect(activated).rejects.toThrow(/needs `access`/);
      await expect(activated).rejects.not.toHaveProperty('error');
    });
  });

  describe('a route open to guests', () => {
    const openRoute: AuthOptions = {
      public: true,
      permissions: 'courses:read_content',
      access: { courses: { param: 'lectureId', of: 'lecture' } },
    };
    const id = '3f1c1b0e-6a3f-4b9e-9c58-1a2b3c4d5e6f';
    const lectureOf = (is_preview: boolean) => ({
      course: { academy_id: null },
      is_author: false,
      role: null,
      is_preview,
    });
    const run = (header?: string) => {
      const { context, request } = contextFor(header, { lectureId: id });
      return { request, result: guard.canActivate(context) };
    };

    beforeEach(() => {
      options = openRoute;
    });

    it('lets a guest in when the resource is open, without reading the token', async () => {
      resolver.resolve.mockResolvedValue(lectureOf(true));
      const { request, result } = run('Bearer broken');

      await expect(result).resolves.toBe(true);
      expect(request.user).toBeNull();
      expect(resolver.resolve).toHaveBeenCalledWith(id, null, 'lecture');
      expect(tokens.verifyAccess).not.toHaveBeenCalled();
    });

    it('asks a guest to sign in for anything else', async () => {
      resolver.resolve.mockResolvedValue(lectureOf(false));

      await expect(run().result).rejects.toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('refuses a bad token there, so that the app refreshes it', async () => {
      resolver.resolve.mockResolvedValue(lectureOf(false));
      tokens.verifyAccess.mockImplementation(() => {
        throw new AppException(ErrorCode.INVALID_ACCESS_TOKEN);
      });

      await expect(run('Bearer old').result).rejects.toThrow(
        errorWith(ErrorCode.INVALID_ACCESS_TOKEN),
      );
    });

    it('still needs a confirmed email of a signed-in caller', async () => {
      resolver.resolve.mockResolvedValue(lectureOf(false));
      tokens.verifyAccess.mockReturnValue(
        claims(Role.teacher, { email_confirmed: false }),
      );
      sessions.get.mockResolvedValue(session({ role: Role.teacher }));

      await expect(run('Bearer ok').result).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_NOT_CONFIRMED),
      );
    });

    it('404s an unknown lecture', async () => {
      resolver.resolve.mockResolvedValue(null);

      await expect(run().result).rejects.toThrow(
        errorWith(ErrorCode.LECTURE_NOT_FOUND),
      );
    });
  });
});
