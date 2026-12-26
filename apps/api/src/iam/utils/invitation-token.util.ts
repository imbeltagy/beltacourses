import { createHash, randomBytes } from 'node:crypto';
import { INVITATION_TOKEN_BYTES } from '../constants/academies.constants';

export function newInvitationToken(): string {
  return randomBytes(INVITATION_TOKEN_BYTES).toString('base64url');
}

export function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('base64url');
}
