import { Reflector } from '@nestjs/core';
import { Role } from '../../../src/iam/prisma/generated/client';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import { Auth } from '../../../src/iam/decorators/auth.decorator';

/**
 * The type-level half is checked by `tsc` (ts-jest and `check-types`):
 * every `@ts-expect-error` below fails to compile if the line stops being an
 * error.
 */
describe('@Auth', () => {
  it('stores its options as metadata', () => {
    class A {
      @Auth({ roles: Role.super_admin })
      route() {}
    }

    expect(new Reflector().get(AUTH_OPTIONS_KEY, A.prototype.route)).toEqual({
      roles: Role.super_admin,
    });
  });

  it('documents the reasons for a 403', () => {
    class A {
      @Auth({ public: false })
      confirmed() {}
      @Auth({ public: false, ignore_email_confirmation: true })
      anyone() {}
      @Auth({ roles: Role.admin })
      restricted() {}
    }
    const forbidden = (route: () => void) =>
      (
        Reflect.getMetadata('swagger/apiResponse', route) as Record<
          string,
          { description: string } | undefined
        >
      )['403']?.description;

    expect(forbidden(A.prototype.confirmed)).toMatch(/^`EMAIL_NOT_CONFIRMED`/);
    expect(forbidden(A.prototype.anyone)).toBeUndefined();
    expect(forbidden(A.prototype.restricted)).toMatch(
      /`FORBIDDEN`.*`EMAIL_NOT_CONFIRMED`/,
    );
  });

  it('accepts the valid shapes', () => {
    class A {
      @Auth({ public: true })
      a() {}
      @Auth({ public: false })
      b() {}
      @Auth({ public: false, roles: [Role.admin] })
      c() {}
      @Auth({ roles: [Role.admin, Role.super_admin] })
      d() {}
      @Auth({ permissions: 'users:read' })
      e() {}
      @Auth({ roles: Role.admin, permissions: ['users:read'] })
      f() {}
      @Auth({ public: false, ignore_email_confirmation: true })
      g() {}
      @Auth({ roles: Role.admin, ignore_email_confirmation: [Role.admin] })
      h() {}
      @Auth({
        permissions: 'academies:leave',
        access: { academies: { param: 'academyId' } },
      })
      i() {}
    }

    expect(A).toBeDefined();
  });

  it('rejects invalid shapes at compile time', () => {
    class A {
      // @ts-expect-error an empty object says nothing about who may call
      @Auth({})
      empty() {}
      // @ts-expect-error public routes cannot name roles
      @Auth({ public: true, roles: Role.admin })
      publicWithRoles() {}
      // @ts-expect-error public routes cannot name permissions
      @Auth({ public: true, permissions: 'users:read' })
      publicWithPermissions() {}
      // @ts-expect-error public routes never check the email
      @Auth({ public: true, ignore_email_confirmation: true })
      publicWithIgnore() {}
      // @ts-expect-error says nothing about who may call
      @Auth({ ignore_email_confirmation: true })
      onlyIgnore() {}
      // @ts-expect-error unknown permission string
      @Auth({ permissions: 'users:fly' })
      unknownPermission() {}
      // @ts-expect-error `access` without a permission checks nothing
      @Auth({ public: false, access: { academies: { param: 'id' } } })
      accessWithoutPermission() {}
      // @ts-expect-error no resolver for this resource
      @Auth({ permissions: 'users:read', access: { users: { param: 'id' } } })
      unknownResource() {}
    }

    expect(A).toBeDefined();
  });
});
