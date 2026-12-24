import { PublishingEventsHandler } from '../../../../src/courses/modules/publishing/publishing-events.handler';
import type { PublishingRepository } from '../../../../src/courses/modules/publishing/publishing.repository';
import type { OutboxService } from '../../../../src/events/outbox.service';

type Handler = (payload: { user_id: string }, at: Date) => Promise<void>;

describe('PublishingEventsHandler', () => {
  it('closes the own courses of a deleted user, as of the deletion', async () => {
    const handlers = new Map<string, Handler>();
    const repository = { closeOwnCourses: jest.fn() };
    new PublishingEventsHandler(
      {
        on: (name: string, handler: Handler) => handlers.set(name, handler),
      } as unknown as OutboxService,
      repository as unknown as PublishingRepository,
    );
    const at = new Date();

    await handlers.get('user.deleted')?.({ user_id: 'user-1' }, at);

    expect(repository.closeOwnCourses).toHaveBeenCalledWith('user-1', at);
  });
});
