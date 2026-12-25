import { AcademyInvitationMapper } from '../../../src/academies/mappers/academy-invitation.mapper';
import { academyRow, invitationRow } from '../../helpers/rows';

describe('AcademyInvitationMapper', () => {
  it('exposes no token, hash or inviter', () => {
    const row = invitationRow();

    expect({ ...AcademyInvitationMapper.toDto(row) }).toEqual({
      id: 'invitation-1',
      email: 'new@beltacourses.com',
      role: 'teacher',
      profit_share: null,
      status: 'pending',
      expires_at: row.expires_at,
      created_at: row.created_at,
    });
  });

  it('shows only the id, name and logo of the academy to the invited person', () => {
    const lookup = AcademyInvitationMapper.toLookupDto({
      academy: academyRow({
        description: 'About',
        logo_id: 'file-1',
        logo_url: 'https://cdn/x.png',
      }),
      email: 'new@beltacourses.com',
      role: 'teacher',
      profit_share: 40,
      has_account: false,
    });

    expect(JSON.parse(JSON.stringify(lookup))).toEqual({
      academy: {
        id: 'academy-1',
        name: 'Belta Academy',
        logo: { id: 'file-1', url: 'https://cdn/x.png' },
      },
      email: 'new@beltacourses.com',
      role: 'teacher',
      profit_share: 40,
      has_account: false,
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
