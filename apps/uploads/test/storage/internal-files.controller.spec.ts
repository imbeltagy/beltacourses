import { ErrorCode } from '@repo/backend/errors';
import { AUTH_OPTIONS_KEY } from '../../src/auth/auth.decorator';
import { InternalFilesController } from '../../src/storage/internal-files.controller';
import type { StorageService } from '../../src/storage/storage.service';
import { errorWith } from '../helpers/error-with';

describe('InternalFilesController', () => {
  const storage = {
    uploadForwardedImage: jest.fn(),
    claim: jest.fn(),
    unclaim: jest.fn(),
    link: jest.fn(),
    release: jest.fn(),
    signPlaybackUrl: jest.fn(),
  };
  const controller = new InternalFilesController(
    storage as unknown as StorageService,
  );
  const at = '2026-08-01T00:00:00.000Z';

  it('is for the API only', () => {
    expect(
      Reflect.getMetadata(AUTH_OPTIONS_KEY, InternalFilesController),
    ).toEqual({ caller: 'api' });
  });

  it('stores a forwarded image under the name it was sent with', async () => {
    storage.uploadForwardedImage.mockResolvedValue({ id: 'id-1', url: 'u' });
    const file = { buffer: Buffer.from('x'), size: 1 } as Express.Multer.File;

    await expect(
      controller.uploadImage({ id: 'id-1', name: 'a.png' }, file),
    ).resolves.toEqual({ id: 'id-1', url: 'u' });
    expect(storage.uploadForwardedImage).toHaveBeenCalledWith('id-1', {
      buffer: file.buffer,
      size: 1,
      originalname: 'a.png',
    });
  });

  it('refuses a request without a file', async () => {
    await expect(
      controller.uploadImage({ id: 'id-1', name: 'a.png' }),
    ).rejects.toThrow(errorWith(ErrorCode.VALIDATION_FAILED));
  });

  it('answers a claim with what was taken', async () => {
    const claimed = { id: 'a', url: 'u', fresh: true };
    storage.claim.mockResolvedValue([claimed]);
    const dto = {
      user_id: 'user-1',
      purpose: 'avatar' as const,
      type: 'image' as const,
      at,
      ids: ['a'],
    };

    const [found] = await controller.claim(dto);

    expect({ ...found }).toEqual(claimed);
    expect(storage.claim).toHaveBeenCalledWith(dto);
  });

  it('passes on which claim to undo', async () => {
    await controller.unclaim({ ids: ['a'], user_id: 'user-1', at });

    expect(storage.unclaim).toHaveBeenCalledWith(['a'], 'user-1', new Date(at));
  });

  it('passes on when a link and a release happened', async () => {
    await controller.link({ ids: ['a'], at });
    await controller.release({ ids: ['b'], at });

    expect(storage.link).toHaveBeenCalledWith(['a'], new Date(at));
    expect(storage.release).toHaveBeenCalledWith(['b'], new Date(at));
  });
});
