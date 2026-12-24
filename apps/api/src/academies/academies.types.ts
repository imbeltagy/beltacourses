import {
  AcademyInvitationStatus,
  type AcademyInvitation,
  type Prisma,
} from '@repo/db';
import type { InvitableRole } from './academies.constants';

export const ACADEMY_MEMBER_INCLUDE = {
  user: { include: { avatar: true } },
} as const satisfies Prisma.AcademyMemberInclude;

export type AcademyMemberWithUser = Prisma.AcademyMemberGetPayload<{
  include: typeof ACADEMY_MEMBER_INCLUDE;
}>;

export const MemberStatus = {
  active: 'active',
  left: 'left',
} as const;

export type MemberStatus = (typeof MemberStatus)[keyof typeof MemberStatus];

export const InvitationStatus = {
  ...AcademyInvitationStatus,
  expired: 'expired',
} as const;

export type InvitationStatus =
  (typeof InvitationStatus)[keyof typeof InvitationStatus];

export type NewInvitation = Pick<
  AcademyInvitation,
  'academy_id' | 'email' | 'token_hash' | 'expires_at' | 'invited_by'
> & { role: InvitableRole };
