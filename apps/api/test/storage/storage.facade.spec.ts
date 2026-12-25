import { Logger } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import {
  StorageFacade,
  type FileClaims,
} from '../../src/storage/storage.facade';
import type { UploadsAdapter } from '../../src/storage/uploads.adapter';
import { errorWith } from '../helpers/error-with';

const owner = { userId: 'user-1', purpose: 'avatar' } as const;
const file = { buffer: Buffer.from('x'), originalname: 'a.png', size: 1 };

describe('StorageFacade', () => {
  const uploads = {
    uploadImage: jest.fn(),
    claim: jest.fn(),
    release: jest.fn(),
    unclaim: jest.fn(),
    signPlaybackUrl: jest.fn(),
  };
  const facade = new StorageFacade(uploads as unknown as UploadsAdapter);
  const claimed = (id: string, fresh = true) => ({
    id,
    url: `${id}-url`,
    fresh,
  });
  const failAfter = (take: (claims: FileClaims) => Promise<unknown>) =>
    facade.saving(async (claims) => {
      await take(claims);
      throw new Error('db down');
    });

  beforeEach(() => jest.resetAllMocks());
  afterEach(() => jest.restoreAllMocks());

  it('claims for the user and the purpose, and gives the link', async () => {
    uploads.claim.mockResolvedValue([claimed('a')]);

    await expect(
      facade.saving((claims) => claims.image(owner, 'a')),
    ).resolves.toEqual({ id: 'a', url: 'a-url' });
    expect(uploads.claim).toHaveBeenCalledWith({
      user_id: 'user-1',
      purpose: 'avatar',
      type: 'image',
      at: expect.any(Date) as Date,
      ids: ['a'],
    });
    expect(uploads.release).not.toHaveBeenCalled();
  });

  it('claims videos by id and images by url', async () => {
    uploads.claim.mockResolvedValue([claimed('a')]);

    await facade.saving(async (claims) => {
      await claims.video(owner, 'v');
      await claims.imagesByUrl(owner, ['u']);
    });

    expect(uploads.claim.mock.calls).toEqual([
      [expect.objectContaining({ type: 'video', ids: ['v'] })],
      [expect.objectContaining({ type: 'image', urls: ['u'] })],
    ]);
  });

  it('gives back what it claimed, as of the claim, when the save fails', async () => {
    uploads.claim
      .mockResolvedValueOnce([claimed('new')])
      .mockResolvedValueOnce([claimed('held', false)]);

    await expect(
      failAfter(async (claims) => {
        await claims.image(owner, 'new');
        await claims.image(owner, 'held');
      }),
    ).rejects.toThrow('db down');

    const [{ at }] = uploads.claim.mock.calls[0] as [{ at: Date }];
    expect(uploads.unclaim).toHaveBeenCalledWith(['new'], 'user-1', at);
    expect(uploads.release).not.toHaveBeenCalled();
  });

  it('releases a forwarded image whose upload timed out', async () => {
    uploads.uploadImage.mockRejectedValue(new Error('timeout'));

    await expect(
      facade.saving((claims) => claims.upload(file)),
    ).rejects.toThrow('timeout');

    const [id] = uploads.uploadImage.mock.calls[0] as [string];
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(uploads.release).toHaveBeenCalledWith([id], expect.any(Date));
  });

  it('keeps the error of the save when giving back fails too', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    uploads.claim.mockResolvedValue([claimed('a')]);
    uploads.unclaim.mockRejectedValue(new Error('down'));

    await expect(
      failAfter((claims) => claims.image(owner, 'a')),
    ).rejects.toThrow('db down');
  });

  it('answers not found when a claim gives nothing', async () => {
    uploads.claim.mockResolvedValue([]);

    await expect(
      facade.saving((claims) => claims.image(owner, 'a')),
    ).rejects.toThrow(errorWith(ErrorCode.FILE_NOT_FOUND));
  });

  it('asks for a playback link', async () => {
    await facade.signPlaybackUrl('a');

    expect(uploads.signPlaybackUrl).toHaveBeenCalledWith('a');
  });
});
