import { Role } from '../prisma/generated/client';
import type { Permission } from '../constants/permissions.constants';
import type { RequestUser } from '../types/auth.types';

/** One granted string vs one required string. */
export function matchesPermission(granted: string, required: string): boolean {
  if (granted === '*') return true;

  const grantedSegments = granted.split(':');
  const requiredSegments = required.split(':');
  if (grantedSegments.length !== requiredSegments.length) return false;

  return grantedSegments.every(
    (segment, i) => segment === '*' || segment === requiredSegments[i],
  );
}

/** Every required string must be matched by at least one granted string. */
export function hasAllPermissions(
  granted: readonly string[],
  required: readonly string[],
): boolean {
  return required.every((requiredPermission) =>
    granted.some((grantedPermission) =>
      matchesPermission(grantedPermission, requiredPermission),
    ),
  );
}

/** Held on every resource: by `super_admin`, or through an admin's group. */
export function hasGlobalPermission(
  user: Pick<RequestUser, 'role' | 'permissions'>,
  permission: Permission,
): boolean {
  return (
    user.role === Role.super_admin ||
    hasAllPermissions(user.permissions, [permission])
  );
}

/** `academies:read` gives `academies`. */
export function resourceOf(permission: string): string {
  return permission.slice(0, permission.indexOf(':'));
}
