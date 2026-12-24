import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SendAcademyInvitationDto } from '../../../../src/academies/dto/request/send-academy-invitation.dto';

const failing = (body: object) =>
  validateSync(plainToInstance(SendAcademyInvitationDto, body)).map(
    ({ property }) => property,
  );

describe('SendAcademyInvitationDto', () => {
  it('trims and lowercases the email', () => {
    const body = { email: ' Jane@Belta.COM ', role: 'teacher' };

    expect(failing(body)).toEqual([]);
    expect(plainToInstance(SendAcademyInvitationDto, body).email).toBe(
      'jane@belta.com',
    );
  });

  it.each(['owner', 'student', undefined])('refuses the role %s', (role) => {
    expect(failing({ email: 'a@b.co', role })).toEqual(['role']);
  });

  it.each([null, 5, 'nonsense'])('refuses the email %s', (email) => {
    expect(failing({ email, role: 'teacher' })).toEqual(['email']);
  });

  const teacher = { email: 'a@b.co', role: 'teacher' };

  it.each([0, 100, undefined])('accepts the share %s of a teacher', (share) => {
    expect(failing({ ...teacher, profit_share: share })).toEqual([]);
  });

  it.each([-1, 101, 1.5, '40', null])('refuses the share %j', (share) => {
    expect(failing({ ...teacher, profit_share: share })).toEqual([
      'profit_share',
    ]);
  });

  it('refuses a share for a moderator', () => {
    expect(
      failing({ ...teacher, role: 'academy_moderator', profit_share: 40 }),
    ).toEqual(['profit_share']);
  });
});
