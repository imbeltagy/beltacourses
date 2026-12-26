import { ErrorCode } from '@repo/backend/errors';
import { Role } from '../../../../src/iam/prisma/generated/client';
import { errorWith } from '../../../helpers/error-with';
import type { PasswordResetRepository } from '../../../../src/iam/modules/auth/password-reset.repository';
import { PasswordResetService } from '../../../../src/iam/modules/auth/password-reset.service';
import type { PasswordResetClaims } from '../../../../src/iam/types/token.types';
import type { TokensUtil } from '../../../../src/iam/utils/tokens.util';

const USER = { id: 'user-1', email: 'j@x.com', role: Role.student };
const CLAIMS = { sub: 'user-1', jti: 'jti-1' } as PasswordResetClaims;

describe('PasswordResetService', () => {
  let service: PasswordResetService;
  let tokensUtil: {
    signPasswordReset: jest.Mock;
    verifyPasswordReset: jest.Mock;
  };
  let repository: {
    saveJti: jest.Mock;
    getJti: jest.Mock;
    consumeJti: jest.Mock;
    deleteJti: jest.Mock;
    startCooldown: jest.Mock;
  };

  beforeEach(() => {
    tokensUtil = {
      signPasswordReset: jest.fn().mockReturnValue('a-token'),
      verifyPasswordReset: jest.fn().mockReturnValue(CLAIMS),
    };
    repository = {
      saveJti: jest.fn().mockResolvedValue(undefined),
      getJti: jest.fn(),
      consumeJti: jest.fn(),
      deleteJti: jest.fn().mockResolvedValue(undefined),
      startCooldown: jest.fn(),
    };
    service = new PasswordResetService(
      tokensUtil as unknown as TokensUtil,
      repository as unknown as PasswordResetRepository,
    );
  });

  describe('issueToken', () => {
    it('stores the signed jti for exactly the token lifetime', async () => {
      await expect(service.issueToken(USER, 1800)).resolves.toBe('a-token');

      const [user, jti, ttl] = tokensUtil.signPasswordReset.mock.calls[0] as [
        unknown,
        string,
        number,
      ];
      expect(user).toBe(USER);
      expect(ttl).toBe(1800);
      expect(repository.saveJti).toHaveBeenCalledWith('user-1', jti, 1800);
    });

    it('uses a new jti each time', async () => {
      await service.issueToken(USER, 1800);
      await service.issueToken(USER, 1800);

      const jtis = (repository.saveJti.mock.calls as string[][]).map(
        ([, jti]) => jti,
      );
      expect(new Set(jtis).size).toBe(2);
    });
  });

  it('verifyToken delegates to TokensUtil', () => {
    expect(service.verifyToken('a-token')).toBe(CLAIMS);
    expect(tokensUtil.verifyPasswordReset).toHaveBeenCalledWith('a-token');
  });

  describe('assertUsable', () => {
    it('passes for the latest jti and leaves it in place', async () => {
      repository.getJti.mockResolvedValue('jti-1');

      await expect(service.assertUsable(CLAIMS)).resolves.toBeUndefined();
      expect(repository.consumeJti).not.toHaveBeenCalled();
    });

    it.each([['jti-2'], [null]])(
      'rejects when %s is stored',
      async (stored) => {
        repository.getJti.mockResolvedValue(stored);

        await expect(service.assertUsable(CLAIMS)).rejects.toThrow(
          errorWith(ErrorCode.INVALID_RESET_TOKEN),
        );
      },
    );
  });

  describe('consume', () => {
    it('passes when this call deleted the jti', async () => {
      repository.consumeJti.mockResolvedValue(true);

      await expect(service.consume(CLAIMS)).resolves.toBeUndefined();
      expect(repository.consumeJti).toHaveBeenCalledWith('user-1', 'jti-1');
    });

    it('rejects the loser of two parallel submits', async () => {
      repository.consumeJti.mockResolvedValue(false);

      await expect(service.consume(CLAIMS)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_RESET_TOKEN),
      );
    });
  });

  it('cancelToken deletes the stored jti', async () => {
    await service.cancelToken('user-1');

    expect(repository.deleteJti).toHaveBeenCalledWith('user-1');
  });

  it('startEmailCooldown runs for a minute', async () => {
    repository.startCooldown.mockResolvedValue(true);

    await expect(service.startEmailCooldown('user-1')).resolves.toBe(true);
    expect(repository.startCooldown).toHaveBeenCalledWith('user-1', 60);
  });
});
