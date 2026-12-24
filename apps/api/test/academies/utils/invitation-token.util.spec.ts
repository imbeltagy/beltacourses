import {
  hashInvitationToken,
  newInvitationToken,
} from '../../../src/academies/utils/invitation-token.util';

describe('invitation token', () => {
  it('is 32 random bytes, in a form that is safe in a link', () => {
    const token = newInvitationToken();

    expect(token).toMatch(/^[\w-]{43}$/);
    expect(newInvitationToken()).not.toBe(token);
  });

  it('is stored as a stable hash that does not contain it', () => {
    const token = newInvitationToken();

    expect(hashInvitationToken(token)).toBe(hashInvitationToken(token));
    expect(hashInvitationToken(token)).not.toContain(token);
  });
});
