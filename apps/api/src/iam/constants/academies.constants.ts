import { AcademyRole } from '../prisma/generated/client';

export const ACADEMY_NAME_MIN_LENGTH = 2;
export const ACADEMY_NAME_MAX_LENGTH = 100;
export const ACADEMY_DESCRIPTION_MAX_LENGTH = 1000;

export const INVITABLE_ROLES = [
  AcademyRole.academy_moderator,
  AcademyRole.teacher,
] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

/** A whole percent: the story asks for no fractions, and money is split in cents. */
export const PROFIT_SHARE_MIN = 0;
export const PROFIT_SHARE_MAX = 100;

export const INVITATION_TTL_DAYS = 7;
export const INVITATION_TOKEN_BYTES = 32;

export const ANSWER_INVITATION_THROTTLE = {
  default: { limit: 30, ttl: 60_000 }, // In milliseconds
};

export const SEND_INVITATION_THROTTLE_LIMIT = 10;
export const SEND_INVITATION_THROTTLE_TTL = 60_000; // In milliseconds
