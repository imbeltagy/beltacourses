import type { OutboxService } from '../../src/events/outbox.service';
import { StorageEventsHandler } from '../../src/storage/storage-events.handler';
import type { UploadsAdapter } from '../../src/storage/uploads.adapter';

type Handler = (
  payload: { file_ids: string[]; sole_use?: boolean },
  at: Date,
) => Promise<void>;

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

  it.each([
    [undefined, false],
    [true, true],
  ])('links with sole_use %s', async (sole_use, expected) => {
    await handlers.get('files.linked')?.({ file_ids: ['a'], sole_use }, at);

    expect(uploads.link).toHaveBeenLastCalledWith(['a'], at, expected);
  });

  it('releases with the time it happened', async () => {
    await handlers.get('files.released')?.({ file_ids: ['a'] }, at);

    expect(uploads.release).toHaveBeenCalledWith(['a'], at);
  });
});
