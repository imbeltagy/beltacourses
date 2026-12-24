import { AcademyRole } from '@repo/db';
import { AcademyMemberMapper } from '../../../src/academies/mappers/academy-member.mapper';
import type { AcademyMemberWithUser } from '../../../src/academies/types/academies.types';
import { academyMemberRow, fileRow, userRow } from '../../helpers/rows';

const mapOne = (row: AcademyMemberWithUser, viewer: AcademyRole | null) => {
  const { data } = AcademyMemberMapper.toListDto(
    { data: [row], meta: { total: 1, page: 1, limit: 20 } },
    viewer,
  );
  return JSON.parse(JSON.stringify(data[0])) as unknown;
};

describe('AcademyMemberMapper', () => {
  const row = academyMemberRow({
    user: { ...userRow(), avatar: fileRow() },
    deleted_at: new Date('2026-09-01T00:00:00.000Z'),
  });
  const visibleToAll = {
    user: {
      id: 'user-1',
      name: 'Jane Doe',
      email: 'student@beltacourses.com',
      avatar: { id: 'file-1', url: 'https://cdn/x.png' },
    },
    joined_at: '2026-08-01T00:00:00.000Z',
  };

  it('gives a teacher only the name, email, avatar and joining date', () => {
    expect(mapOne(row, AcademyRole.teacher)).toEqual(visibleToAll);
  });

  it.each([AcademyRole.owner, AcademyRole.academy_moderator, null])(
    'adds the role, status and leaving date for %s',
    (viewer) => {
      expect(mapOne(row, viewer)).toEqual({
        ...visibleToAll,
        role: 'teacher',
        status: 'left',
        left_at: '2026-09-01T00:00:00.000Z',
      });
    },
  );

  it('shows a current member as active', () => {
    expect(mapOne(academyMemberRow(), AcademyRole.owner)).toMatchObject({
      status: 'active',
      left_at: null,
    });
  });
});
