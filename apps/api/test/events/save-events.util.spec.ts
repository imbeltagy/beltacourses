import type { Prisma } from '../../src/iam/prisma/generated/client';
import { saveEvents } from '../../src/events/save-events.util';

describe('saveEvents', () => {
  it('saves every event through the transaction of the caller', async () => {
    const createMany = jest.fn();
    const tx = { outboxEvent: { createMany } };

    const ids = await saveEvents(tx as unknown as Prisma.TransactionClient, [
      { name: 'files.linked', payload: { file_ids: ['a'] } },
      { name: 'files.released', payload: { file_ids: ['b'] } },
    ]);

    const created_at = expect.any(Date) as Date;
    const [first, second] = ids;
    expect(createMany).toHaveBeenCalledWith({
      data: [
        {
          id: first,
          name: 'files.linked',
          payload: { file_ids: ['a'] },
          created_at,
        },
        {
          id: second,
          name: 'files.released',
          payload: { file_ids: ['b'] },
          created_at,
        },
      ],
    });
    expect(first).not.toBe(second);
  });
});
