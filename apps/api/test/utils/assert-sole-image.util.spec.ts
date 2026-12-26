import { ErrorCode } from '@repo/backend/errors';
import type { Prisma } from '../../src/iam/prisma/generated/client';
import { assertSoleImage } from '../../src/utils/assert-sole-image.util';
import { errorWith } from '../helpers/error-with';

describe('assertSoleImage', () => {
  const tx = { $executeRaw: jest.fn() } as unknown as Prisma.TransactionClient;

  it.each([null, undefined])('asks nothing for %s', async (id) => {
    const count = jest.fn();

    await assertSoleImage(tx, id, count);

    expect(count).not.toHaveBeenCalled();
  });

  it('passes while one row holds the file', async () => {
    await expect(
      assertSoleImage(tx, 'a', () => Promise.resolve(1)),
    ).resolves.toBeUndefined();
  });

  it('refuses a second holder', async () => {
    await expect(
      assertSoleImage(tx, 'a', () => Promise.resolve(2)),
    ).rejects.toThrow(errorWith(ErrorCode.FILE_ALREADY_USED));
  });
});
