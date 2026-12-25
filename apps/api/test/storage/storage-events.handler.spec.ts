import type { OutboxService } from '../../src/events/outbox.service';
import { StorageEventsHandler } from '../../src/storage/storage-events.handler';
import type { UploadsAdapter } from '../../src/storage/uploads.adapter';

type Handler = (payload: { file_ids: string[] }, at: Date) => Promise<void>;

describe('StorageEventsHandler', () => {
  const handlers = new Map<string, Handler>();
  const outbox = {
    on: (name: string, handler: Handler) => handlers.set(name, handler),
  };
  const uploads = { link: jest.fn(), release: jest.fn() };
  new StorageEventsHandler(
    outbox as unknown as OutboxService,
    uploads as unknown as UploadsAdapter,
  );
  const at = new Date();

  it('links with the time it happened', async () => {
    await handlers.get('files.linked')?.({ file_ids: ['a'] }, at);

    expect(uploads.link).toHaveBeenCalledWith(['a'], at);
  });

  it('releases with the time it happened', async () => {
    await handlers.get('files.released')?.({ file_ids: ['a'] }, at);

    expect(uploads.release).toHaveBeenCalledWith(['a'], at);
  });
});
