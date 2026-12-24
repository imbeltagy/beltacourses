import { normalizeEmail } from '../../../src/iam/utils/email.util';

describe('normalizeEmail', () => {
  it('ignores case and surrounding spaces', () => {
    expect(normalizeEmail('  Jane@Belta.COM ')).toBe('jane@belta.com');
  });
});
