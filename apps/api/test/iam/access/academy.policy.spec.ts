import { AcademyRole } from '../../../src/iam/prisma/generated/client';
import { academyPolicy } from '../../../src/iam/access/academy.policy';

describe('academyPolicy', () => {
  it('gives an owner everything except leaving', () => {
    expect([...academyPolicy({ role: AcademyRole.owner })].sort()).toEqual([
      'academies:cancel_invitation',
      'academies:create_course',
      'academies:read',
      'academies:read_courses',
      'academies:read_invitations',
      'academies:read_members',
      'academies:remove_member',
      'academies:send_invitation',
      'academies:set_profit_share',
      'academies:update',
    ]);
  });

  it('gives a moderator everything except updating', () => {
    expect(
      [...academyPolicy({ role: AcademyRole.academy_moderator })].sort(),
    ).toEqual([
      'academies:cancel_invitation',
      'academies:create_course',
      'academies:leave',
      'academies:read',
      'academies:read_courses',
      'academies:read_invitations',
      'academies:read_members',
      'academies:remove_member',
      'academies:send_invitation',
      'academies:set_profit_share',
    ]);
  });

  it('lets a teacher read, see members and leave', () => {
    expect([...academyPolicy({ role: AcademyRole.teacher })].sort()).toEqual([
      'academies:create_course',
      'academies:leave',
      'academies:read',
      'academies:read_courses',
      'academies:read_members',
    ]);
  });

  it('gives nothing to someone who is not an active member', () => {
    expect(academyPolicy({ role: null })).toEqual([]);
  });
});
