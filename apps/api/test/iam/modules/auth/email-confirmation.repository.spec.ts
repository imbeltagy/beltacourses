import type { RedisService } from '@repo/backend/redis';
import { EmailConfirmationRepository } from '../../../../src/iam/modules/auth/email-confirmation.repository';

const CONFIRMATION = { userId: 'user-1', email: 'j@x.com' };

describe('EmailConfirmationRepository', () => {
  let repository: EmailConfirmationRepository;
  let client: { set: jest.Mock; get: jest.Mock; del: jest.Mock };

  beforeEach(() => {
    client = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
      del: jest.fn(),
    };
    repository = new EmailConfirmationRepository({
      client,
    } as unknown as RedisService);
  });

  it('save stores the confirmation under the hash with a lifetime', async () => {
    await repository.save('hash-1', CONFIRMATION, 86400);

    expect(client.set).toHaveBeenCalledWith(
      'email-confirmation:hash-1',
      JSON.stringify(CONFIRMATION),
      'EX',
      86400,
    );
  });

  it('find reads the confirmation back', async () => {
    client.get.mockResolvedValue(JSON.stringify(CONFIRMATION));

    await expect(repository.find('hash-1')).resolves.toEqual(CONFIRMATION);
    expect(client.get).toHaveBeenCalledWith('email-confirmation:hash-1');
  });

  it('find gives null for an unknown hash', async () => {
    client.get.mockResolvedValue(null);

    await expect(repository.find('hash-1')).resolves.toBeNull();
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
      'email-confirmation-cooldown:user-1',
      '1',
      'EX',
      60,
      'NX',
    );
  });

  it('clearCooldown deletes the key', async () => {
    await repository.clearCooldown('user-1');

    expect(client.del).toHaveBeenCalledWith(
      'email-confirmation-cooldown:user-1',
    );
  });
});
