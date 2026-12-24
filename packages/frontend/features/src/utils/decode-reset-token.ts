import { decodeJwtPayload } from "./decode-jwt-payload";

type ResetTokenClaims = {
  email: string;
  /** Seconds since the epoch. */
  exp: number;
};

/**
 * Reads the claims for display only; the API is what verifies the token.
 * Returns only the claims it could read, so a broken token gives `{}`.
 */
export function decodeResetToken(token: string): Partial<ResetTokenClaims> {
  const claims = decodeJwtPayload(token);

  return {
    ...(typeof claims.email === "string" &&
      claims.email && { email: claims.email }),
    ...(typeof claims.exp === "number" && { exp: claims.exp }),
  };
}
