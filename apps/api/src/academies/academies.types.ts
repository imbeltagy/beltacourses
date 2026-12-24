import type { Prisma } from '@repo/db';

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
