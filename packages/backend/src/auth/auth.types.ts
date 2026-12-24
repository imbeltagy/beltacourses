// Types only: an app without the main database must not load its client.
import type { Role } from '@repo/db';

/** Which login flow issued a token pair. Decides the issuer and the TTLs. */
export type AuthKind = 'client' | 'moderator';

/** Snapshot stored in Redis under `session:{sid}`. */
export type Session = {
  userId: string;
  role: Role;
  groupId: string | null;
  permissions: string[];
  hashedRefreshToken: string;
};

export type AccessClaims = {
  sub: string;
  sid: string;
  role: Role;
  email: string;
  name: string;
  /** Absent from a token issued before the claim existed. */
  email_confirmed?: boolean;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
};
