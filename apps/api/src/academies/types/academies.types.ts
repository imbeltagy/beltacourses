import {
  AcademyInvitationStatus,
  type Academy,
  type AcademyInvitation,
  type Prisma,
} from '@repo/db';
import { ACADEMY_INCLUDE } from '../../iam/access/access.types';
import type { InvitableRole } from '../constants/academies.constants';

export type AcademyName = Pick<Academy, 'id' | 'name'>;

export type PublicAcademiesQuery = {
  search?: string;
  page: number;
  limit: number;
};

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

export const INVITATION_INCLUDE = {
  academy: { include: ACADEMY_INCLUDE },
} as const satisfies Prisma.AcademyInvitationInclude;

export type InvitationWithAcademy = Prisma.AcademyInvitationGetPayload<{
  include: typeof INVITATION_INCLUDE;
}>;

export type InvitationLookup = Pick<
  InvitationWithAcademy,
  'academy' | 'email' | 'role' | 'profit_share'
> & { has_account: boolean };

export type NewInvitation = Pick<
  AcademyInvitation,
  'academy_id' | 'email' | 'token_hash' | 'expires_at' | 'invited_by'
> & { role: InvitableRole; profit_share?: number };
