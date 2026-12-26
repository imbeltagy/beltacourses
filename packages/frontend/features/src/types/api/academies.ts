import type { ImageChange } from "./storage";
import type { Paginated, PaginationQuery } from "./common";

/** The roles an academy can invite someone as. */
export const INVITABLE_ROLES = ["academy_moderator", "teacher"] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

/** A member's role in one academy, separate from the account's `Role`. */
export const ACADEMY_ROLES = ["owner", ...INVITABLE_ROLES] as const;
export type AcademyRole = (typeof ACADEMY_ROLES)[number];

export type AcademyLogo = {
  id: string;
  url: string;
};

export type InvitingAcademy = {
  id: string;
  name: string;
  logo: AcademyLogo | null;
};

/** An academy as listed in its member's profile. */
export type UserAcademy = InvitingAcademy & {
  role: AcademyRole;
};

export type Academy = {
  id: string;
  name: string;
  description: string | null;
  logo: AcademyLogo | null;
  created_at: string;
  updated_at: string;
};

export type ListAcademiesQuery = PaginationQuery & {
  /** Matches the name, case-insensitive. */
  search?: string;
};

export type ListAcademiesResponse = Paginated<Academy>;

export type AcademyDetails = Academy & {
  /** The caller's own role. `null` for someone who is not a member. */
  role: AcademyRole | null;
};

export type CreateAcademyInput = {
  name: string;
  description?: string;
  logo?: ImageChange;
};

export type UpdateAcademyInput = {
  name?: string;
  /** `null` clears it. */
  description?: string | null;
  logo?: ImageChange;
};

export const MEMBER_STATUSES = ["active", "left"] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export type AcademyMember = {
  user: {
    id: string;
    name: string;
    email: string;
    avatar: { id: string; url: string } | null;
  };
  joined_at: string;
  /** Percent. `null` until set. A teacher gets it only on their own row. */
  profit_share?: number | null;
  role?: AcademyRole;
  status?: MemberStatus;
  left_at?: string | null;
};

export type ListAcademyMembersQuery = PaginationQuery & {
  /** Matches name or email, case-insensitive. */
  search?: string;
  role?: AcademyRole;
  status?: MemberStatus;
};

export type ListAcademyMembersResponse = Paginated<AcademyMember>;

export const INVITATION_STATUSES = [
  "pending",
  "accepted",
  "declined",
  "cancelled",
  "expired",
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export type AcademyInvitation = {
  id: string;
  email: string;
  role: InvitableRole;
  status: InvitationStatus;
  profit_share: number | null;
  expires_at: string;
  created_at: string;
};

export type ListAcademyInvitationsQuery = PaginationQuery & {
  /** Matches the email, case-insensitive. */
  search?: string;
  role?: InvitableRole;
  status?: InvitationStatus;
};

export type ListAcademyInvitationsResponse = Paginated<AcademyInvitation>;

export type SendAcademyInvitationInput = {
  email: string;
  role: InvitableRole;
  /** Percent. Teachers only. */
  profit_share?: number;
};

export type InvitationTokenRequest = {
  token: string;
};

export type InvitationLookup = {
  academy: InvitingAcademy;
  email: string;
  role: InvitableRole;
  has_account: boolean;
  profit_share: number | null;
};
