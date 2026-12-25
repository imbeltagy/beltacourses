import { JwtService } from '@nestjs/jwt';
import { bearerToken, TOKEN_ALGORITHM, verifyToken } from '@repo/backend/auth';
import { AppException, ErrorCode } from '@repo/backend/errors';

export type AppName = 'api' | 'uploads';

const APP_TOKEN_TYP = 'app+jwt';
const APP_TOKEN_TTL_SECONDS = 60;
const APP_CLOCK_TOLERANCE_SECONDS = 10;

/**
 * Tokens one app signs to call another. They prove who calls, never who the user is: a user
 * the call is made for goes in the request.
 */
export class AppTokens {
  private readonly jwt: JwtService;

  constructor(
    private readonly self: AppName,
    secret: string,
  ) {
    this.jwt = new JwtService({ secret });
  }

  signFor(receiver: AppName): string {
    return this.jwt.sign(
      {},
      {
        algorithm: TOKEN_ALGORITHM,
        header: { alg: TOKEN_ALGORITHM, typ: APP_TOKEN_TYP },
        issuer: this.self,
        audience: receiver,
        expiresIn: APP_TOKEN_TTL_SECONDS,
      },
    );
  }

  /** `header` is the `Authorization` header of the request. */
  assertFrom(caller: AppName, header: string | undefined): void {
    const token = bearerToken(header);
    if (!token) throw new AppException(ErrorCode.UNAUTHORIZED);
    const claims = verifyToken<{ exp?: number }>(this.jwt, token, {
      typ: APP_TOKEN_TYP,
      audience: this.self,
      issuer: [caller],
      error: ErrorCode.UNAUTHORIZED,
      clockTolerance: APP_CLOCK_TOLERANCE_SECONDS,
    });
    if (!claims.exp) throw new AppException(ErrorCode.UNAUTHORIZED);
  }
}
