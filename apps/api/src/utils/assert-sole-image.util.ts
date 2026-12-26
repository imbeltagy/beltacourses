import { AppException, ErrorCode } from '@repo/backend/errors';
import { lockFiles, type RawTransaction } from './lock-files.util';

/**
 * For an avatar or a logo: one row only may hold a file, or replacing it there would release it
 * under the other. Call it after the write, with how many rows hold the file now.
 */
export async function assertSoleImage(
  tx: RawTransaction,
  id: unknown,
  countHolders: (id: string) => Promise<number>,
): Promise<void> {
  if (typeof id !== 'string') return;
  await lockFiles(tx, [id]);
  if ((await countHolders(id)) > 1) {
    throw new AppException(ErrorCode.FILE_ALREADY_USED);
  }
}
