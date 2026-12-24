import {
  AcademyInvitationStatus,
  type AcademyInvitation,
  type Prisma,
} from '@repo/db';

export type InvitationToAnswer = Pick<
  AcademyInvitation,
  'id' | 'token_hash' | 'academy_id' | 'email' | 'role'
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

/** Reuses the row of an ended membership. */
export async function saveInvitedMember(
  tx: Prisma.TransactionClient,
  userId: string,
  { academy_id, role }: Pick<InvitationToAnswer, 'academy_id' | 'role'>,
): Promise<void> {
  await tx.academyMember.upsert({
    where: { academy_id_user_id: { academy_id, user_id: userId } },
    create: { academy_id, user_id: userId, role },
    update: { role, joined_at: new Date(), deleted_at: null },
  });
}
