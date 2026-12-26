import {
  AcademyInvitationStatus,
  type AcademyInvitation,
  type Prisma,
} from '../prisma/generated/client';

export type InvitationToAnswer = Pick<
  AcademyInvitation,
  'id' | 'token_hash' | 'academy_id' | 'email' | 'role' | 'profit_share'
>;

/** False when it was answered, cancelled, resent or has expired since it was read. */
export async function claimInvitation(
  tx: Prisma.TransactionClient,
  { id, token_hash }: Pick<InvitationToAnswer, 'id' | 'token_hash'>,
  answer: 'accepted' | 'declined',
): Promise<boolean> {
  const claimed = await tx.academyInvitation.updateMany({
    where: {
      id,
      token_hash,
      status: AcademyInvitationStatus.pending,
      expires_at: { gt: new Date() },
    },
    data: { status: answer },
  });
  return claimed.count > 0;
}

/**
 * Reuses the row of an ended membership, and cancels the academy's other pending
 * invitations of the same email.
 */
export async function joinInvitedMember(
  tx: Prisma.TransactionClient,
  userId: string,
  {
    academy_id,
    email,
    role,
    profit_share,
  }: Pick<InvitationToAnswer, 'academy_id' | 'email' | 'role' | 'profit_share'>,
): Promise<void> {
  // Without one in the invitation, a share from an earlier membership stays: the courses
  // they wrote then still need it.
  const share = profit_share ?? undefined;
  await tx.academyMember.upsert({
    where: { academy_id_user_id: { academy_id, user_id: userId } },
    create: { academy_id, user_id: userId, role, profit_share: share },
    update: {
      role,
      profit_share: share,
      joined_at: new Date(),
      deleted_at: null,
    },
  });
  await tx.academyInvitation.updateMany({
    where: { academy_id, email, status: AcademyInvitationStatus.pending },
    data: { status: AcademyInvitationStatus.cancelled },
  });
}
