import type { JwtService } from '@nestjs/jwt';
import { AppException, type ErrorCode } from '@repo/backend/errors';

export const TOKEN_ALGORITHM = 'HS256';

export type ExpectedToken = {
  typ: string;
  audience: string;
  issuer: [string, ...string[]];
  error: ErrorCode;
  /** Seconds the clocks of the signer and the receiver may differ. */
  clockTolerance?: number;
};

/**
 * Checks signature, alg, typ, aud and iss. Every failure collapses to the same `error`, so a
 * caller cannot tell which check a token failed.
 */
export function verifyToken<T extends object>(
  jwt: JwtService,
  token: string,
  { typ, audience, issuer, error, clockTolerance }: ExpectedToken,
): T {
  try {
    const decoded = jwt.decode<{ header?: { typ?: string } } | null>(token, {
      complete: true,
    });
    if (decoded?.header?.typ !== typ) throw new AppException(error);
    return jwt.verify<T>(token, {
      algorithms: [TOKEN_ALGORITHM],
      audience,
      issuer,
      clockTolerance,
    });
  } catch {
    throw new AppException(error);
  }
}
