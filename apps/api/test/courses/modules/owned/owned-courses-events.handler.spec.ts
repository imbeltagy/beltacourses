import { OwnedCoursesEventsHandler } from '../../../../src/courses/modules/owned/owned-courses-events.handler';
import type { OwnedCoursesRepository } from '../../../../src/courses/modules/owned/owned-courses.repository';
import type { OutboxService } from '../../../../src/events/outbox.service';

describe('OwnedCoursesEventsHandler', () => {
  it('grants on a completed purchase and revokes on a refunded one', async () => {
    const handlers = new Map<string, (payload: object) => Promise<void>>();
    const repository = { grant: jest.fn(), revoke: jest.fn() };
    new OwnedCoursesEventsHandler(
      {
        on: (name: string, handler: (payload: object) => Promise<void>) =>
          handlers.set(name, handler),
      } as unknown as OutboxService,
      repository as unknown as OwnedCoursesRepository,
    );
    const purchase = { purchase_id: 'p', user_id: 'u', course_id: 'c' };

    await handlers.get('purchase.completed')?.(purchase);
    await handlers.get('purchase.refunded')?.(purchase);

    expect(repository.grant).toHaveBeenCalledWith(purchase);
    expect(repository.revoke).toHaveBeenCalledWith(purchase);
  });
});
