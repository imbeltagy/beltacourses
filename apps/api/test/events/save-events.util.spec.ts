import type { Prisma } from '@repo/db';
import { saveEvents } from '../../src/events/save-events.util';

describe('saveEvents', () => {
  it('saves every event through the transaction of the caller', async () => {
    const createMany = jest.fn();
    const tx = { outboxEvent: { createMany } };

    await saveEvents(tx as unknown as Prisma.TransactionClient, [
      { name: 'files.linked', payload: { file_ids: ['a'] } },
      { name: 'files.released', payload: { file_ids: ['b'] } },
    ]);

    const created_at = expect.any(Date) as Date;
    expect(createMany).toHaveBeenCalledWith({
      data: [
        { name: 'files.linked', payload: { file_ids: ['a'] }, created_at },
        { name: 'files.released', payload: { file_ids: ['b'] }, created_at },
      ],
    });
  });
});
