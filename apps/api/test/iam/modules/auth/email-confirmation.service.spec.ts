import { createHash } from 'node:crypto';
import { ErrorCode } from '@repo/backend/errors';
import type { EmailConfirmationRepository } from '../../../../src/iam/modules/auth/email-confirmation.repository';
import { EmailConfirmationService } from '../../../../src/iam/modules/auth/email-confirmation.service';
import { errorWith } from '../../../helpers/error-with';

const USER = { id: 'user-1', email: 'j@x.com' };
const CONFIRMATION = { userId: 'user-1', email: 'j@x.com' };

const sha256 = (token: string) =>
  createHash('sha256').update(token).digest('base64url');

describe('EmailConfirmationService', () => {
  let service: EmailConfirmationService;
  let repository: {
    save: jest.Mock;
    find: jest.Mock;
    startCooldown: jest.Mock;
    clearCooldown: jest.Mock;
  };

  beforeEach(() => {
    repository = {
      save: jest.fn().mockResolvedValue(undefined),
      find: jest.fn(),
      startCooldown: jest.fn(),
      clearCooldown: jest.fn().mockResolvedValue(undefined),
    };
    service = new EmailConfirmationService(
      repository as unknown as EmailConfirmationRepository,
    );
  });

  describe('issueToken', () => {
    it('returns 32 random bytes and stores only their hash, for 24 hours', async () => {
      const token = await service.issueToken(USER);

      expect(Buffer.from(token, 'base64url')).toHaveLength(32);
      expect(repository.save).toHaveBeenCalledWith(
        sha256(token),
        CONFIRMATION,
        24 * 60 * 60,
      );
    });

    it('issues a new token each time', async () => {
      const first = await service.issueToken(USER);

      await expect(service.issueToken(USER)).resolves.not.toBe(first);
    });
  });

  describe('verifyToken', () => {
    it('looks the token up by its hash', async () => {
      repository.find.mockResolvedValue(CONFIRMATION);

      await expect(service.verifyToken('a-token')).resolves.toEqual(
        CONFIRMATION,
      );
      expect(repository.find).toHaveBeenCalledWith(sha256('a-token'));
    });

    it('rejects an unknown or expired token', async () => {
      repository.find.mockResolvedValue(null);

      await expect(service.verifyToken('a-token')).rejects.toThrow(
        errorWith(ErrorCode.INVALID_CONFIRMATION_TOKEN),
      );
    });
  });

  it('startEmailCooldown runs for a minute', async () => {
    repository.startCooldown.mockResolvedValue(true);

    await expect(service.startEmailCooldown('user-1')).resolves.toBe(true);
    expect(repository.startCooldown).toHaveBeenCalledWith('user-1', 60);
  });

  it('clearEmailCooldown clears it for the user', async () => {
    await service.clearEmailCooldown('user-1');

    expect(repository.clearCooldown).toHaveBeenCalledWith('user-1');
  });
});
