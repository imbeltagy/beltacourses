import { AcademyRole } from '../../../src/iam/prisma/generated/client';
import { canManageRole } from '../../../src/iam/utils/academy-roles.util';

describe('canManageRole', () => {
  const { owner, academy_moderator, teacher } = AcademyRole;

  it.each([
    [owner, academy_moderator, true],
    [owner, teacher, true],
    [academy_moderator, academy_moderator, false],
    [academy_moderator, owner, false],
    [academy_moderator, teacher, true],
    [null, academy_moderator, true],
    [null, teacher, true],
  ])('%s manages %s: %s', (caller, target, expected) => {
    expect(canManageRole(caller, target)).toBe(expected);
  });
});
