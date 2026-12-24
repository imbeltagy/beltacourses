import type { Role } from "../types/api/users";
import { decodeJwtPayload } from "./decode-jwt-payload";

const ROLES_USABLE_UNCONFIRMED: unknown[] = [
  "student",
  "teacher",
] satisfies Role[];

/** What the access token says; it can be older than the user's profile. */
export type EmailConfirmationClaims = {
  isConfirmed: boolean;
  isBlocked: boolean;
};

/** `true` when a user with this role can do nothing until they confirm. */
export function isBlockedUntilConfirmed({
  role,
  confirmed,
}: {
  role: unknown;
  confirmed: boolean;
}): boolean {
  return !confirmed && !ROLES_USABLE_UNCONFIRMED.includes(role);
}

/** No token, or one without the claims, counts as unconfirmed and blocked. */
export function readEmailConfirmationClaims(
  accessToken: string | undefined,
): EmailConfirmationClaims {
  const { role, email_confirmed } = decodeJwtPayload(accessToken ?? "");
  const isConfirmed = email_confirmed === true;

  return {
    isConfirmed,
    isBlocked: isBlockedUntilConfirmed({ role, confirmed: isConfirmed }),
  };
}
