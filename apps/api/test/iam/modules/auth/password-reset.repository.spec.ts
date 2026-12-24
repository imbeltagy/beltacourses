import type { RedisService } from '@repo/backend/redis';
import { PasswordResetRepository } from '../../../../src/iam/modules/auth/password-reset.repository';

describe('PasswordResetRepository', () => {
  let repository: PasswordResetRepository;
  let client: {
    set: jest.Mock;
    get: jest.Mock;
    del: jest.Mock;
    eval: jest.Mock;
  };

  beforeEach(() => {
    client = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
      del: jest.fn().mockResolvedValue(1),
      eval: jest.fn(),
    };
    repository = new PasswordResetRepository({
      client,
    } as unknown as RedisService);
  });

  it('saveJti overwrites the latest jti with the token lifetime', async () => {
    await repository.saveJti('user-1', 'jti-1', 1800);

    expect(client.set).toHaveBeenCalledWith(
      'password-reset:user-1',
      'jti-1',
      'EX',
      1800,
    );
  });

  it('getJti reads the latest jti', async () => {
    client.get.mockResolvedValue('jti-1');

    await expect(repository.getJti('user-1')).resolves.toBe('jti-1');
    expect(client.get).toHaveBeenCalledWith('password-reset:user-1');
  });

  it('deleteJti removes the latest jti', async () => {
    await repository.deleteJti('user-1');

    expect(client.del).toHaveBeenCalledWith('password-reset:user-1');
  });

  it.each([
    [1, true],
    [0, false],
  ])('consumeJti maps script result %d to %s', async (result, expected) => {
    client.eval.mockResolvedValue(result);

    await expect(repository.consumeJti('user-1', 'jti-1')).resolves.toBe(
      expected,
    );
    expect(client.eval).toHaveBeenCalledWith(
      expect.stringContaining('DEL'),
      1,
      'password-reset:user-1',
      'jti-1',
    );
  });

  it.each([
    ['OK', true],
    [null, false],
  ])('startCooldown maps SET NX result %s to %s', async (result, expected) => {
    client.set.mockResolvedValue(result);

    await expect(repository.startCooldown('user-1', 60)).resolves.toBe(
      expected,
    );
    expect(client.set).toHaveBeenCalledWith(
      'password-reset-cooldown:user-1',
      '1',
      'EX',
      60,
      'NX',
    );
  });
});
