import { AppException, ErrorCode } from '@repo/backend/errors';
import type { AccessClaims, AuthKind, Session } from './auth.types';

export function authKindOf(role: string): AuthKind {
  return role === 'admin' || role === 'super_admin' ? 'moderator' : 'client';
}

export function bearerToken(header: string | undefined): string | undefined {
  if (!header?.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim() || undefined;
}

/** A session that was ended, or that belongs to someone else, is refused. */
export function assertSessionOf(
  session: Session | null,
  claims: Pick<AccessClaims, 'sub'>,
): asserts session is Session {
  if (!session || session.userId !== claims.sub) {
    throw new AppException(ErrorCode.SESSION_EXPIRED);
  }
}
