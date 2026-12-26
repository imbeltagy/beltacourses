import {
  AcademyInvitationStatus,
  type AcademyInvitation,
  type Prisma,
} from '../prisma/generated/client';
import { InvitationStatus } from '../types/academies.types';

export function invitationStatusOf({
  status,
  expires_at,
}: Pick<AcademyInvitation, 'status' | 'expires_at'>): InvitationStatus {
  return status === AcademyInvitationStatus.pending && expires_at <= new Date()
    ? InvitationStatus.expired
    : status;
}

/** The rows `invitationStatusOf` gives this status. */
export function whereInvitationStatus(
  status: InvitationStatus,
): Prisma.AcademyInvitationWhereInput {
  switch (status) {
    case InvitationStatus.expired:
      return {
        status: AcademyInvitationStatus.pending,
        expires_at: { lte: new Date() },
      };
    case InvitationStatus.pending:
      return { status, expires_at: { gt: new Date() } };
    default:
      return { status };
  }
}
