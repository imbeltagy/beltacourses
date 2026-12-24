import { JwtService } from '@nestjs/jwt';
import { AppTokens } from '../../src/app-token';
import { ErrorCode } from '../../src/errors';
import { errorWith } from '../helpers/error-with';

const SECRET = 'a'.repeat(32);
const api = new AppTokens('api', SECRET);
const uploads = new AppTokens('uploads', SECRET);
const refused = errorWith(ErrorCode.UNAUTHORIZED);

const sign = (
  claims: object,
  header: { typ?: string } = { typ: 'app+jwt' },
  secret = SECRET,
) =>
  `Bearer ${new JwtService({ secret }).sign(claims, {
    header: { alg: 'HS256', ...header },
  })}`;

const valid = () => ({
  iss: 'api',
  aud: 'uploads',
  exp: Math.floor(Date.now() / 1000) + 60,
});

describe('AppTokens', () => {
  it('takes a token from the caller for this app, a minute long', () => {
    const token = api.signFor('uploads');

    expect(() => uploads.assertFrom('api', `Bearer ${token}`)).not.toThrow();
    const { iat, exp } = new JwtService().decode<{ iat: number; exp: number }>(
      token,
    );
    expect(exp - iat).toBe(60);
  });

  it.each([
    ['no header', undefined],
    ['another scheme', 'Basic abc'],
    ['another audience', sign({ ...valid(), aud: 'api' })],
    ['another issuer', sign({ ...valid(), iss: 'uploads' })],
    ['an expired token', sign({ ...valid(), exp: 1 })],
    ['no expiry', sign({ iss: 'api', aud: 'uploads' })],
    ['a user token', sign(valid(), { typ: 'at+jwt' })],
    ['another secret', sign(valid(), { typ: 'app+jwt' }, 'b'.repeat(32))],
  ])('refuses %s', (_, header) => {
    expect(() => uploads.assertFrom('api', header)).toThrow(refused);
  });
});
