import { ErrorCode } from '@repo/backend/errors';
import type { IamPrismaService } from '../../../../src/iam/prisma/iam-prisma.service';
import { AcademyInvitationsRepository } from '../../../../src/iam/modules/invitations/academy-invitations.repository';
import { errorWith } from '../../../helpers/error-with';
import { invitationRow } from '../../../helpers/rows';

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
  let academyMember: { findFirst: jest.Mock; upsert: jest.Mock };
  let user: { update: jest.Mock };
  let $queryRaw: jest.Mock;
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
    academyMember = {
      findFirst: jest.fn().mockResolvedValue(null),
      upsert: jest.fn(),
    };
    user = { update: jest.fn() };
    $queryRaw = jest.fn().mockResolvedValue([{ id: 'user-1' }]);
    const $transaction = jest.fn((run: unknown) =>
      typeof run === 'function'
        ? (run as (tx: unknown) => unknown)({
            academyInvitation,
            academyMember,
            user,
            $queryRaw,
          })
        : Promise.resolve([[], 0]),
    );
    repository = new AcademyInvitationsRepository({
      client: { academyInvitation, academyMember, $transaction },
    } as unknown as IamPrismaService);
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

  describe('accept', () => {
    const accept = () => repository.accept('user-1', invitationRow());

    it('claims the invitation, joins, cancels the other ones and confirms the email', async () => {
      await accept();

      expect(academyInvitation.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'invitation-1',
          token_hash: 'token-hash',
          status: 'pending',
          expires_at: { gt: expect.any(Date) as Date },
        },
        data: { status: 'accepted' },
      });
      expect(academyMember.upsert).toHaveBeenCalledWith({
        where: {
          academy_id_user_id: { academy_id: 'academy-1', user_id: 'user-1' },
        },
        create: { academy_id: 'academy-1', user_id: 'user-1', role: 'teacher' },
        update: {
          role: 'teacher',
          joined_at: expect.any(Date) as Date,
          deleted_at: null,
        },
      });
      expect(academyInvitation.updateMany).toHaveBeenLastCalledWith({
        where: {
          academy_id: 'academy-1',
          email: invitationRow().email,
          status: 'pending',
        },
        data: { status: 'cancelled' },
      });
      expect(user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { confirmed: true },
      });
    });

    it.each([
      [
        'a deleted user',
        () => $queryRaw.mockResolvedValue([]),
        ErrorCode.USER_NOT_FOUND,
      ],
      [
        'an answered invitation',
        () => academyInvitation.updateMany.mockResolvedValue({ count: 0 }),
        ErrorCode.INVALID_INVITATION_TOKEN,
      ],
      [
        'a current member',
        () => academyMember.findFirst.mockResolvedValue({ id: 'member-1' }),
        ErrorCode.ALREADY_ACADEMY_MEMBER,
      ],
    ])('refuses %s', async (_, arrange, error) => {
      arrange();

      await expect(accept()).rejects.toThrow(errorWith(error));
      expect(academyMember.upsert).not.toHaveBeenCalled();
      expect(user.update).not.toHaveBeenCalled();
    });
  });

  it.each([
    [1, true],
    [0, false],
  ])('decline: %d changed rows give %s', async (count, expected) => {
    academyInvitation.updateMany.mockResolvedValue({ count });

    await expect(repository.decline(invitationRow())).resolves.toBe(expected);
    expect(academyInvitation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'declined' } }),
    );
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
