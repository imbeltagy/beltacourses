import { JwtService } from '@nestjs/jwt';
import { ErrorCode } from '@repo/backend/errors';
import { Role } from '../../../src/iam/prisma/generated/client';
import { errorWith } from '../../helpers/error-with';

type TokensUtilCtor =
  typeof import('../../../src/iam/utils/tokens.util').TokensUtil;

const ACCESS = 'access-secret';
const REFRESH = 'refresh-secret';
const RESET = 'reset-secret';
const DOMAIN = 'https://api.example.com';

const CLIENT = {
  id: 'user-1',
  email: 'student@beltacourses.com',
  name: 'Jane Doe',
  role: Role.student,
  confirmed: false,
};
const MODERATOR = {
  id: 'admin-1',
  email: 'admin@beltacourses.com',
  name: 'Admin Doe',
  role: Role.admin,
  confirmed: true,
};

/** constants read process.env at import time, so each scenario reloads the module. */
function load(env: {
  access?: string;
  refresh?: string;
  reset?: string;
  domain?: string;
}): TokensUtilCtor {
  jest.resetModules();
  const set = (key: string, value?: string) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  set('ACCESS_TOKEN_SECRET', env.access);
  set('REFRESH_TOKEN_SECRET', env.refresh);
  set('RESET_PASSWORD_TOKEN_SECRET', env.reset);
  set('API_DOMAIN', env.domain);
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unsafe-return
  return require('../../../src/iam/utils/tokens.util').TokensUtil;
}

describe('TokensUtil', () => {
  let tokens: InstanceType<TokensUtilCtor>;

  beforeEach(() => {
    const TokensUtil = load({
      access: ACCESS,
      refresh: REFRESH,
      reset: RESET,
      domain: DOMAIN,
    });
    tokens = new TokensUtil();
  });

  afterEach(() => {
    delete process.env.ACCESS_TOKEN_SECRET;
    delete process.env.REFRESH_TOKEN_SECRET;
    delete process.env.RESET_PASSWORD_TOKEN_SECRET;
    delete process.env.API_DOMAIN;
  });

  describe('constructor', () => {
    it('names every missing variable in one error', () => {
      const TokensUtil = load({});

      expect(() => new TokensUtil()).toThrow(
        'Missing required environment variables: ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET, RESET_PASSWORD_TOKEN_SECRET, API_DOMAIN',
      );
    });

    it('names only the missing one', () => {
      const TokensUtil = load({
        access: ACCESS,
        refresh: REFRESH,
        reset: RESET,
      });

      expect(() => new TokensUtil()).toThrow(
        'Missing required environment variables: API_DOMAIN',
      );
    });

    it('does not throw on import', () => {
      expect(() => load({})).not.toThrow();
    });
  });

  describe('signPair', () => {
    it('signs a client pair with 30 min / 7 d lifetimes', () => {
      const pair = tokens.signPair(CLIENT, 'sid-1');

      expect(pair).toMatchObject({
        token_type: 'Bearer',
        expires_in: 1800,
        refresh_expires_in: 604800,
      });
    });

    it('signs a moderator pair with 5 min / 10 h lifetimes', () => {
      const pair = tokens.signPair(MODERATOR, 'sid-1');

      expect(pair).toMatchObject({
        expires_in: 300,
        refresh_expires_in: 36000,
      });
    });

    it('puts the documented claims and headers in the access token', () => {
      const { access_token } = tokens.signPair(CLIENT, 'sid-1');
      const decoded = new JwtService().decode(access_token, {
        complete: true,
      });

      expect(decoded.header).toEqual({ alg: 'HS256', typ: 'at+jwt' });
      expect(decoded.payload).toEqual({
        sub: 'user-1',
        sid: 'sid-1',
        role: Role.student,
        email: CLIENT.email,
        name: CLIENT.name,
        email_confirmed: false,
        iss: `${DOMAIN}/auth/login`,
        aud: DOMAIN,
        iat: expect.any(Number) as number,
        exp: expect.any(Number) as number,
      });
    });

    it('puts the documented claims and headers in the refresh token', () => {
      const { refresh_token } = tokens.signPair(MODERATOR, 'sid-1');
      const decoded = new JwtService().decode(refresh_token, {
        complete: true,
      });

      expect(decoded.header).toEqual({ alg: 'HS256', typ: 'rt+jwt' });
      expect(decoded.payload).toEqual({
        sid: 'sid-1',
        userId: 'admin-1',
        jti: expect.any(String) as string,
        iss: `${DOMAIN}/auth/moderators/login`,
        aud: DOMAIN,
        iat: expect.any(Number) as number,
        exp: expect.any(Number) as number,
      });
    });
  });

  it('signs different refresh tokens for two pairs issued in the same second', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00Z'));
    try {
      const first = tokens.signPair(CLIENT, 'sid-1');
      const second = tokens.signPair(CLIENT, 'sid-1');

      expect(second.refresh_token).not.toBe(first.refresh_token);
    } finally {
      jest.useRealTimers();
    }
  });

  describe('verifyAccess', () => {
    it('returns the claims of a valid token', () => {
      const { access_token } = tokens.signPair(MODERATOR, 'sid-1');

      expect(tokens.verifyAccess(access_token)).toMatchObject({
        sub: 'admin-1',
        sid: 'sid-1',
        role: Role.admin,
        email_confirmed: true,
        iss: `${DOMAIN}/auth/moderators/login`,
      });
    });

    it('rejects a refresh token', () => {
      const { refresh_token } = tokens.signPair(CLIENT, 'sid-1');

      expect(() => tokens.verifyAccess(refresh_token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects garbage', () => {
      expect(() => tokens.verifyAccess('nope')).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects a token signed with another secret', () => {
      const forged = new JwtService({ secret: 'other' }).sign(
        { sub: 'u', sid: 's', role: Role.student },
        {
          header: { alg: 'HS256', typ: 'at+jwt' },
          issuer: `${DOMAIN}/auth/login`,
          audience: DOMAIN,
        },
      );

      expect(() => tokens.verifyAccess(forged)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    const forge = (
      header: Record<string, string>,
      claims: Record<string, unknown>,
      algorithm: 'HS256' | 'HS512' = 'HS256',
    ) =>
      new JwtService({ secret: ACCESS }).sign(
        { sub: 'u', sid: 's', role: Role.student, ...claims },
        { algorithm, header: { alg: algorithm, ...header } as never },
      );

    it('rejects another algorithm', () => {
      const token = forge(
        { typ: 'at+jwt' },
        { iss: `${DOMAIN}/auth/login`, aud: DOMAIN },
        'HS512',
      );

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects the default typ JWT', () => {
      const token = forge({}, { iss: `${DOMAIN}/auth/login`, aud: DOMAIN });

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects a wrong audience', () => {
      const token = forge(
        { typ: 'at+jwt' },
        { iss: `${DOMAIN}/auth/login`, aud: 'https://evil' },
      );

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects an unknown issuer', () => {
      const token = forge(
        { typ: 'at+jwt' },
        { iss: `${DOMAIN}/auth/other`, aud: DOMAIN },
      );

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects a moderator role under the client issuer', () => {
      const token = forge(
        { typ: 'at+jwt' },
        { iss: `${DOMAIN}/auth/login`, aud: DOMAIN, role: Role.admin },
      );

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects a client role under the moderators issuer', () => {
      const token = forge(
        { typ: 'at+jwt' },
        { iss: `${DOMAIN}/auth/moderators/login`, aud: DOMAIN },
      );

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects an expired token', () => {
      const token = forge(
        { typ: 'at+jwt' },
        {
          iss: `${DOMAIN}/auth/login`,
          aud: DOMAIN,
          exp: Math.floor(Date.now() / 1000) - 10,
        },
      );

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });
  });

  describe('verifyRefresh', () => {
    it('returns the claims of a valid token', () => {
      const { refresh_token } = tokens.signPair(CLIENT, 'sid-1');

      expect(tokens.verifyRefresh(refresh_token)).toMatchObject({
        sid: 'sid-1',
        userId: 'user-1',
        iss: `${DOMAIN}/auth/login`,
      });
    });

    it('rejects an access token', () => {
      const { access_token } = tokens.signPair(CLIENT, 'sid-1');

      expect(() => tokens.verifyRefresh(access_token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it('rejects garbage', () => {
      expect(() => tokens.verifyRefresh('nope')).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });
  });

  describe('password reset token', () => {
    const forge = (
      secret: string,
      typ: string,
      claims: Record<string, unknown> = {},
    ) =>
      new JwtService({ secret }).sign(
        {
          sub: 'user-1',
          jti: 'jti-1',
          iss: `${DOMAIN}/auth/login`,
          aud: DOMAIN,
          ...claims,
        },
        { header: { alg: 'HS256', typ } },
      );

    it('carries the documented claims, header and lifetime', () => {
      const token = tokens.signPasswordReset(MODERATOR, 'jti-1', 1800);
      const decoded = new JwtService().decode<{
        header: unknown;
        payload: { iat: number; exp: number };
      }>(token, { complete: true });

      expect(decoded.header).toEqual({ alg: 'HS256', typ: 'rpt+jwt' });
      expect(decoded.payload).toEqual({
        sub: 'admin-1',
        email: MODERATOR.email,
        jti: 'jti-1',
        iss: `${DOMAIN}/auth/moderators/login`,
        aud: DOMAIN,
        iat: expect.any(Number) as number,
        exp: expect.any(Number) as number,
      });
      expect(decoded.payload.exp - decoded.payload.iat).toBe(1800);
    });

    it('verifies its own token', () => {
      const token = tokens.signPasswordReset(CLIENT, 'jti-1', 1800);

      expect(tokens.verifyPasswordReset(token)).toMatchObject({
        sub: 'user-1',
        jti: 'jti-1',
      });
    });

    it('accepts the forged shape only with the right secret and typ', () => {
      expect(() =>
        tokens.verifyPasswordReset(forge(RESET, 'rpt+jwt')),
      ).not.toThrow();
    });

    it.each<[string, () => string]>([
      ['garbage', () => 'nope'],
      ['another secret', () => forge('other', 'rpt+jwt')],
      ['another typ', () => forge(RESET, 'at+jwt')],
      ['an expired token', () => forge(RESET, 'rpt+jwt', { exp: 1 })],
      ['a wrong audience', () => forge(RESET, 'rpt+jwt', { aud: 'x' })],
      ['an unknown issuer', () => forge(RESET, 'rpt+jwt', { iss: 'x' })],
      ['a missing jti', () => forge(RESET, 'rpt+jwt', { jti: undefined })],
      ['a missing sub', () => forge(RESET, 'rpt+jwt', { sub: undefined })],
      ['an access token', () => tokens.signPair(CLIENT, 's').access_token],
      ['a refresh token', () => tokens.signPair(CLIENT, 's').refresh_token],
    ])('rejects %s with INVALID_RESET_TOKEN', (_, token) => {
      expect(() => tokens.verifyPasswordReset(token())).toThrow(
        errorWith(ErrorCode.INVALID_RESET_TOKEN),
      );
    });

    it('is refused as an access or refresh token', () => {
      const token = tokens.signPasswordReset(CLIENT, 'jti-1', 1800);

      expect(() => tokens.verifyAccess(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
      expect(() => tokens.verifyRefresh(token)).toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });
  });

  describe('kindOfIssuer', () => {
    it('maps the two issuers and nothing else', () => {
      expect(tokens.kindOfIssuer(`${DOMAIN}/auth/login`)).toBe('client');
      expect(tokens.kindOfIssuer(`${DOMAIN}/auth/moderators/login`)).toBe(
        'moderator',
      );
      expect(tokens.kindOfIssuer('x')).toBeUndefined();
    });
  });
});
