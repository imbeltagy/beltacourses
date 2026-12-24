import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ThrottlerException, ThrottlerStorageService } from '@nestjs/throttler';
import { CallerThrottlerGuard } from '../../src/throttling';

class TenThrottlerGuard extends CallerThrottlerGuard {
  protected override readonly callerLimit = {
    name: 'ten',
    limit: 10,
    ttl: 60_000,
  };
}

class ThirtyThrottlerGuard extends CallerThrottlerGuard {
  protected override readonly callerLimit = {
    name: 'thirty',
    limit: 30,
    ttl: 60_000,
  };
}

const contextOf = (handler: () => void, id: string) =>
  ({
    getHandler: () => handler,
    getClass: () => Object,
    switchToHttp: () => ({
      getRequest: () => ({ user: { id }, ip: '127.0.0.1' }),
      getResponse: () => ({ header: jest.fn() }),
    }),
  }) as unknown as ExecutionContext;

describe('CallerThrottlerGuard', () => {
  const storage = new ThrottlerStorageService();
  afterAll(() => storage.onApplicationShutdown());

  it.each([
    [TenThrottlerGuard, 10],
    [ThirtyThrottlerGuard, 30],
  ])(
    '%p allows each caller %i per minute over all routes',
    async (Guard, limit) => {
      const guard = new Guard(
        [{ ttl: 1000, limit: 100 }],
        storage,
        new Reflector(),
      );
      await guard.onModuleInit();
      const send = () => {};
      const resend = () => {};

      for (let i = 0; i < limit; i++) {
        const context = contextOf(i % 2 ? send : resend, 'user-1');
        await expect(guard.canActivate(context)).resolves.toBe(true);
      }

      await expect(
        guard.canActivate(contextOf(send, 'user-1')),
      ).rejects.toThrow(ThrottlerException);
      await expect(guard.canActivate(contextOf(send, 'user-2'))).resolves.toBe(
        true,
      );
    },
  );
});
