import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppException, ErrorCode } from '@repo/backend/errors';
import {
  ACCESS_TOKEN_SECRET,
  API_DOMAIN,
  CLIENT_LOGIN_PATH,
  MODERATOR_LOGIN_PATH,
} from './auth.constants';
import type { AccessClaims, AuthKind } from './auth.types';
import { authKindOf } from './auth.util';
import { verifyToken } from './verify-token.util';

export const ACCESS_TOKEN_TYP = 'at+jwt';

/** Verifies the access tokens of users. The API signs them; every app can check them. */
@Injectable()
export class AccessTokenVerifier {
  private readonly jwt: JwtService;
  private readonly audience: string;
  private readonly issuers: Record<AuthKind, string>;

  constructor() {
    const missing = [
      ['ACCESS_TOKEN_SECRET', ACCESS_TOKEN_SECRET],
      ['API_DOMAIN', API_DOMAIN],
    ]
      .filter(([, value]) => !value)
      .map(([name]) => name);
    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}`,
      );
    }

    this.jwt = new JwtService({ secret: ACCESS_TOKEN_SECRET });
    this.audience = API_DOMAIN as string;
    this.issuers = {
      client: `${API_DOMAIN}${CLIENT_LOGIN_PATH}`,
      moderator: `${API_DOMAIN}${MODERATOR_LOGIN_PATH}`,
    };
  }

  /** Also checks that the role belongs to the flow named by the issuer. */
  verify(token: string): AccessClaims {
    const error = ErrorCode.UNAUTHORIZED;
    const claims = verifyToken<AccessClaims>(this.jwt, token, {
      typ: ACCESS_TOKEN_TYP,
      audience: this.audience,
      issuer: [this.issuers.client, this.issuers.moderator],
      error,
    });
    if (
      typeof claims.sub !== 'string' ||
      typeof claims.sid !== 'string' ||
      this.issuers[authKindOf(claims.role)] !== claims.iss
    ) {
      throw new AppException(error);
    }
    return claims;
  }
}
