import { AcademyRole } from '@repo/db';
import {
  MEMBER_PERMISSIONS,
  PERMISSIONS,
  type RoutePermission,
} from '../constants/permissions.constants';
import type { AcademyAccess } from './access.types';

const GRANTS: Record<AcademyRole, readonly RoutePermission[]> = {
  [AcademyRole.owner]: [
    PERMISSIONS.ACADEMIES_READ,
    PERMISSIONS.ACADEMIES_UPDATE,
    PERMISSIONS.ACADEMIES_READ_MEMBERS,
    PERMISSIONS.ACADEMIES_REMOVE_MEMBER,
    PERMISSIONS.ACADEMIES_READ_INVITATIONS,
    PERMISSIONS.ACADEMIES_SEND_INVITATION,
    PERMISSIONS.ACADEMIES_CANCEL_INVITATION,
  ],
  [AcademyRole.academy_moderator]: [
    PERMISSIONS.ACADEMIES_READ,
    PERMISSIONS.ACADEMIES_READ_MEMBERS,
    PERMISSIONS.ACADEMIES_REMOVE_MEMBER,
    PERMISSIONS.ACADEMIES_READ_INVITATIONS,
    PERMISSIONS.ACADEMIES_SEND_INVITATION,
    PERMISSIONS.ACADEMIES_CANCEL_INVITATION,
    MEMBER_PERMISSIONS.ACADEMIES_LEAVE,
  ],
  [AcademyRole.teacher]: [
    PERMISSIONS.ACADEMIES_READ,
    PERMISSIONS.ACADEMIES_READ_MEMBERS,
    MEMBER_PERMISSIONS.ACADEMIES_LEAVE,
  ],
};

export function academyPolicy({
  role,
}: Pick<AcademyAccess, 'role'>): readonly RoutePermission[] {
  return role === null ? [] : GRANTS[role];
}
