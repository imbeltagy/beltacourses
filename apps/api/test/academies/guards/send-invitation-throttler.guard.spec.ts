import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ThrottlerException, ThrottlerStorageService } from '@nestjs/throttler';
import { SendInvitationThrottlerGuard } from '../../../src/academies/guards/send-invitation-throttler.guard';

const contextOf = (handler: () => void, id: string) =>
  ({
    getHandler: () => handler,
    getClass: () => Object,
    switchToHttp: () => ({
      getRequest: () => ({ user: { id }, ip: '127.0.0.1' }),
      getResponse: () => ({ header: jest.fn() }),
    }),
  }) as unknown as ExecutionContext;

describe('SendInvitationThrottlerGuard', () => {
  const storage = new ThrottlerStorageService();
  afterAll(() => storage.onApplicationShutdown());

  it('allows each caller 10 per minute over all routes', async () => {
    const guard = new SendInvitationThrottlerGuard(
      [{ ttl: 1000, limit: 100 }],
      storage,
      new Reflector(),
    );
    await guard.onModuleInit();
    const send = () => {};
    const resend = () => {};

    for (let i = 0; i < 10; i++) {
      const context = contextOf(i % 2 ? send : resend, 'user-1');
      await expect(guard.canActivate(context)).resolves.toBe(true);
    }

    await expect(guard.canActivate(contextOf(send, 'user-1'))).rejects.toThrow(
      ThrottlerException,
    );
    await expect(guard.canActivate(contextOf(send, 'user-2'))).resolves.toBe(
      true,
    );
  });
});
