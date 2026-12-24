import type { OutboxService } from '../../src/events/outbox.service';
import { StorageEventsHandler } from '../../src/storage/storage-events.handler';
import type { StorageRepository } from '../../src/storage/storage.repository';

type Handler = (payload: { file_ids: string[] }, at: Date) => Promise<void>;

describe('StorageEventsHandler', () => {
  const handlers = new Map<string, Handler>();
  const outbox = {
    on: (name: string, handler: Handler) => handlers.set(name, handler),
  };
  const repository = { link: jest.fn(), release: jest.fn() };
  new StorageEventsHandler(
    outbox as unknown as OutboxService,
    repository as unknown as StorageRepository,
  );

  it.each([
    ['files.linked', repository.link],
    ['files.released', repository.release],
  ])('handles %s with the time it happened', async (name, method) => {
    const at = new Date();

    await handlers.get(name)?.({ file_ids: ['a'] }, at);

    expect(method).toHaveBeenCalledWith(['a'], at);
  });
});
