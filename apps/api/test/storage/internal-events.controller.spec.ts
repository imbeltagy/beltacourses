import { ErrorCode } from '@repo/backend/errors';
import type { OutboxService } from '../../src/events/outbox.service';
import { InternalEventsController } from '../../src/storage/internal-events.controller';
import { errorWith } from '../helpers/error-with';

describe('InternalEventsController', () => {
  const outbox = { processWaiting: jest.fn() };
  const controller = new InternalEventsController(
    outbox as unknown as OutboxService,
  );

  it('answers once every waiting event is handled', async () => {
    outbox.processWaiting.mockResolvedValue(0);

    await expect(controller.deliver()).resolves.toBeUndefined();
  });

  it('refuses while an event is waiting', async () => {
    outbox.processWaiting.mockResolvedValue(2);

    await expect(controller.deliver()).rejects.toThrow(
      errorWith(ErrorCode.SERVICE_UNAVAILABLE),
    );
  });
});
