import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import {
  ACCESS_TOKEN_TYP,
  AccessTokenVerifier,
  authKindOf,
  TOKEN_ALGORITHM,
  verifyToken,
} from '@repo/backend/auth';
import { AppException, ErrorCode } from '@repo/backend/errors';
import {
  ACCESS_TOKEN_SECRET,
  accessTokenTtl,
  API_DOMAIN,
  CLIENT_LOGIN_PATH,
  MODERATOR_LOGIN_PATH,
  REFRESH_TOKEN_SECRET,
  refreshTokenTtl,
  RESET_PASSWORD_TOKEN_SECRET,
} from '../constants/token.constants';
import type {
  AccessClaims,
  PasswordResetClaims,
  RefreshClaims,
  TokenPair,
  TokenSubject,
} from '../types/token.types';
import type { AuthKind } from '../types/auth.types';

const ALGORITHM = TOKEN_ALGORITHM;
const REFRESH_TYP = 'rt+jwt';
const PASSWORD_RESET_TYP = 'rpt+jwt';

/**
 * Signs and verifies every token kind with separate secrets. `alg` is pinned to
 * HS256 on sign and verify, `typ` tells the kinds apart, there is no `kid`.
 * The private `JwtService`s are built directly: `JwtModule` is a `@Module`.
 */
@Injectable()
export class TokensUtil {
  private readonly accessJwt: JwtService;
  private readonly refreshJwt: JwtService;
  private readonly passwordResetJwt: JwtService;
  private readonly audience: string;
  private readonly issuers: Record<AuthKind, string>;
  private readonly accessVerifier: AccessTokenVerifier;

  constructor() {
    const missing: string[] = [];
    if (!ACCESS_TOKEN_SECRET) missing.push('ACCESS_TOKEN_SECRET');
    if (!REFRESH_TOKEN_SECRET) missing.push('REFRESH_TOKEN_SECRET');
    if (!RESET_PASSWORD_TOKEN_SECRET) {
      missing.push('RESET_PASSWORD_TOKEN_SECRET');
    }
    if (!API_DOMAIN) missing.push('API_DOMAIN');
    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}`,
      );
    }

    this.accessVerifier = new AccessTokenVerifier();
    this.accessJwt = new JwtService({ secret: ACCESS_TOKEN_SECRET });
    this.refreshJwt = new JwtService({ secret: REFRESH_TOKEN_SECRET });
    this.passwordResetJwt = new JwtService({
      secret: RESET_PASSWORD_TOKEN_SECRET,
    });
    this.audience = API_DOMAIN as string;
    this.issuers = {
      client: `${API_DOMAIN}${CLIENT_LOGIN_PATH}`,
      moderator: `${API_DOMAIN}${MODERATOR_LOGIN_PATH}`,
    };
  }

  kindOf(user: { role: TokenSubject['role'] }): AuthKind {
    return authKindOf(user.role);
  }

  signPair(user: TokenSubject, sid: string): TokenPair {
    const kind = this.kindOf(user);
    const accessTtl = accessTokenTtl(user.role);
    const refreshTtl = refreshTokenTtl(user.role);

    const access_token = this.accessJwt.sign(
      {
        sub: user.id,
        sid,
        role: user.role,
        email: user.email,
        name: user.name,
        email_confirmed: user.confirmed,
      },
      {
        algorithm: ALGORITHM,
        header: { alg: ALGORITHM, typ: ACCESS_TOKEN_TYP },
        issuer: this.issuers[kind],
        audience: this.audience,
        expiresIn: accessTtl,
      },
    );
    const refresh_token = this.refreshJwt.sign(
      // jti: without it two refreshes in one second sign identical tokens,
      // which defeats single-use rotation.
      { sid, userId: user.id, jti: randomUUID() },
      {
        algorithm: ALGORITHM,
        header: { alg: ALGORITHM, typ: REFRESH_TYP },
        issuer: this.issuers[kind],
        audience: this.audience,
        expiresIn: refreshTtl,
      },
    );

    return {
      access_token,
      refresh_token,
      token_type: 'Bearer',
      expires_in: accessTtl,
      refresh_expires_in: refreshTtl,
    };
  }

  verifyAccess(token: string): AccessClaims {
    return this.accessVerifier.verify(token);
  }

  /** Same checks as `verifyAccess`, minus the role (refresh claims carry none). */
  verifyRefresh(token: string): RefreshClaims {
    const error = ErrorCode.UNAUTHORIZED;
    const claims = this.verify<RefreshClaims>(
      this.refreshJwt,
      token,
      REFRESH_TYP,
      error,
    );
    if (
      typeof claims.sid !== 'string' ||
      typeof claims.userId !== 'string' ||
      typeof claims.jti !== 'string'
    ) {
      throw new AppException(error);
    }
    return claims;
  }

  signPasswordReset(
    user: Pick<TokenSubject, 'id' | 'email' | 'role'>,
    jti: string,
    ttlSeconds: number,
  ): string {
    return this.passwordResetJwt.sign(
      { sub: user.id, email: user.email, jti },
      {
        algorithm: ALGORITHM,
        header: { alg: ALGORITHM, typ: PASSWORD_RESET_TYP },
        issuer: this.issuers[this.kindOf(user)],
        audience: this.audience,
        expiresIn: ttlSeconds,
      },
    );
  }

  verifyPasswordReset(token: string): PasswordResetClaims {
    const error = ErrorCode.INVALID_RESET_TOKEN;
    const claims = this.verify<PasswordResetClaims>(
      this.passwordResetJwt,
      token,
      PASSWORD_RESET_TYP,
      error,
    );
    if (typeof claims.sub !== 'string' || typeof claims.jti !== 'string') {
      throw new AppException(error);
    }
    return claims;
  }

  /** The login flow a refresh token was issued by, read from its (verified) `iss`. */
  kindOfIssuer(iss: string): AuthKind | undefined {
    if (iss === this.issuers.client) return 'client';
    if (iss === this.issuers.moderator) return 'moderator';
    return undefined;
  }

  private verify<T extends object>(
    jwt: JwtService,
    token: string,
    typ: string,
    error: ErrorCode,
  ): T {
    return verifyToken<T>(jwt, token, {
      typ,
      audience: this.audience,
      issuer: [this.issuers.client, this.issuers.moderator],
      error,
    });
  }
}
