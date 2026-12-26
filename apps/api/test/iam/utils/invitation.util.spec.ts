import type { Prisma } from '../../../src/iam/prisma/generated/client';
import { joinInvitedMember } from '../../../src/iam/utils/invitation.util';
import { invitationRow } from '../../helpers/rows';

describe('joinInvitedMember', () => {
  const upsert = jest.fn();
  const tx = {
    academyMember: { upsert },
    academyInvitation: { updateMany: jest.fn() },
  } as unknown as Prisma.TransactionClient;

  beforeEach(() => jest.clearAllMocks());

  it('gives the member the proposed share', async () => {
    await joinInvitedMember(tx, 'user-1', invitationRow({ profit_share: 0 }));

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ profit_share: 0 }) as object,
        update: expect.objectContaining({ profit_share: 0 }) as object,
      }),
    );
  });

  it('keeps an earlier share when the invitation has none', async () => {
    await joinInvitedMember(tx, 'user-1', invitationRow());

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ profit_share: undefined }) as object,
      }),
    );
  });
});
