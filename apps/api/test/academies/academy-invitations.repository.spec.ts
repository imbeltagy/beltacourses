import type { PrismaService } from '@repo/backend/prisma';
import { AcademyInvitationsRepository } from '../../src/academies/academy-invitations.repository';
import { invitationRow } from '../helpers/rows';

const { academy_id, email, token_hash, expires_at, invited_by } =
  invitationRow();
const newInvitation = {
  academy_id,
  email,
  role: 'teacher',
  token_hash,
  expires_at,
  invited_by,
} as const;

describe('AcademyInvitationsRepository', () => {
  let academyInvitation: Record<
    | 'findMany'
    | 'count'
    | 'findFirst'
    | 'deleteMany'
    | 'createManyAndReturn'
    | 'updateMany'
    | 'updateManyAndReturn',
    jest.Mock
  >;
  let academyMember: { findFirst: jest.Mock };
  let repository: AcademyInvitationsRepository;

  beforeEach(() => {
    academyInvitation = {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      deleteMany: jest.fn(),
      createManyAndReturn: jest.fn().mockResolvedValue([invitationRow()]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      updateManyAndReturn: jest.fn().mockResolvedValue([invitationRow()]),
    };
    academyMember = { findFirst: jest.fn().mockResolvedValue(null) };
    const $transaction = jest.fn((run: unknown) =>
      typeof run === 'function'
        ? (run as (tx: unknown) => unknown)({ academyInvitation })
        : Promise.resolve([[], 0]),
    );
    repository = new AcademyInvitationsRepository({
      client: { academyInvitation, academyMember, $transaction },
    } as unknown as PrismaService);
  });

  it('filters within one academy', async () => {
    await repository.findMany('academy-1', {
      page: 2,
      limit: 5,
      search: 'jane',
      role: 'teacher',
      status: 'accepted',
    });

    expect(academyInvitation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          academy_id: 'academy-1',
          role: 'teacher',
          status: 'accepted',
          email: { contains: 'jane', mode: 'insensitive' },
        },
        skip: 5,
        take: 5,
      }),
    );
  });

  it('finds a pending invitation only together with its academy', async () => {
    await repository.findPending('academy-1', 'invitation-1');

    expect(academyInvitation.findFirst).toHaveBeenCalledWith({
      where: { id: 'invitation-1', academy_id: 'academy-1', status: 'pending' },
    });
  });

  it('replaces only an expired invitation of the same email and role', async () => {
    await expect(repository.create(newInvitation)).resolves.toEqual(
      invitationRow(),
    );
    expect(academyInvitation.deleteMany).toHaveBeenCalledWith({
      where: {
        academy_id,
        email,
        role: 'teacher',
        status: 'pending',
        expires_at: { lte: expect.any(Date) as Date },
      },
    });
  });

  it('gives null when one is still pending', async () => {
    academyInvitation.createManyAndReturn.mockResolvedValue([]);

    await expect(repository.create(newInvitation)).resolves.toBeNull();
  });

  it('renews and cancels only a pending invitation', async () => {
    academyInvitation.updateManyAndReturn.mockResolvedValue([]);
    const data = { token_hash: 'new', expires_at };
    const where = { id: 'invitation-1', status: 'pending' };

    await expect(repository.renew('invitation-1', data)).resolves.toBeNull();
    await expect(repository.cancel('invitation-1')).resolves.toBe(1);
    expect(academyInvitation.updateManyAndReturn).toHaveBeenCalledWith({
      where,
      data,
    });
    expect(academyInvitation.updateMany).toHaveBeenCalledWith({
      where,
      data: { status: 'cancelled' },
    });
  });

  it.each([
    [null, false],
    [{ id: 'member-1' }, true],
  ])('hasActiveMember: %j gives %s', async (row, expected) => {
    academyMember.findFirst.mockResolvedValue(row);

    await expect(
      repository.hasActiveMember('academy-1', ['user-1']),
    ).resolves.toBe(expected);
    expect(academyMember.findFirst).toHaveBeenCalledWith({
      where: {
        academy_id: 'academy-1',
        user_id: { in: ['user-1'] },
        deleted_at: null,
      },
      select: { id: true },
    });
  });
});
