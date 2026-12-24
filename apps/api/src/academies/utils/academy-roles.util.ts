import { AcademyRole } from '@repo/db';

/** `null` is an admin acting through their permissions. */
export function canManageRole(
  callerRole: AcademyRole | null,
  targetRole: AcademyRole,
): boolean {
  return (
    callerRole !== AcademyRole.academy_moderator ||
    targetRole === AcademyRole.teacher
  );
}
