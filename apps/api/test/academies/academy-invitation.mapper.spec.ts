import { AcademyInvitationMapper } from '../../src/academies/academy-invitation.mapper';
import { invitationRow } from '../helpers/rows';

describe('AcademyInvitationMapper', () => {
  it('exposes no token, hash or inviter', () => {
    const row = invitationRow();

    expect({ ...AcademyInvitationMapper.toDto(row) }).toEqual({
      id: 'invitation-1',
      email: 'new@beltacourses.com',
      role: 'teacher',
      status: 'pending',
      expires_at: row.expires_at,
      created_at: row.created_at,
    });
  });

  it('derives expired for a list item', () => {
    const page = AcademyInvitationMapper.toListDto({
      data: [invitationRow({ expires_at: new Date(0) })],
      meta: { total: 1, page: 1, limit: 20 },
    });

    expect(page.data[0]?.status).toBe('expired');
    expect(page.meta).toMatchObject({ total: 1, page: 1, limit: 20 });
  });
});
