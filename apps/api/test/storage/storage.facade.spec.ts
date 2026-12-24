import { Logger } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import type { StoredFile } from '@repo/backend/uploads-contract';
import { StorageFacade } from '../../src/storage/storage.facade';
import type { UploadsAdapter } from '../../src/storage/uploads.adapter';
import { errorWith } from '../helpers/error-with';
import { storedFile } from '../helpers/rows';

describe('StorageFacade', () => {
  const uploads = {
    uploadImage: jest.fn(),
    find: jest.fn(),
    release: jest.fn(),
    signPlaybackUrl: jest.fn(),
  };
  const facade = new StorageFacade(uploads as unknown as UploadsAdapter);

  beforeEach(() => jest.resetAllMocks());

  it('gives a new image an id of its own', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'a.png', size: 1 };

    await facade.uploadImage(file);

    expect(uploads.uploadImage).toHaveBeenCalledWith(
      expect.stringMatching(/^[0-9a-f-]{36}$/),
      file,
    );
  });

  it('asks by id and by url, and for a playback link', async () => {
    await facade.findByIds(['a']);
    await facade.findByUrls(['u']);
    await facade.signPlaybackUrl('a');

    expect(uploads.find.mock.calls).toEqual([
      [{ ids: ['a'] }],
      [{ urls: ['u'] }],
    ]);
    expect(uploads.signPlaybackUrl).toHaveBeenCalledWith('a');
  });

  describe('discard', () => {
    it('releases as of now', async () => {
      await facade.discard(['a']);

      expect(uploads.release).toHaveBeenCalledWith(['a'], expect.any(Date));
    });

    it('never throws', async () => {
      jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
      uploads.release.mockRejectedValue(new Error('down'));

      await expect(facade.discard(['a'])).resolves.toBeUndefined();
    });

    it('asks nothing for nothing', async () => {
      await facade.discard([]);

      expect(uploads.release).not.toHaveBeenCalled();
    });
  });

  describe('findNewImage', () => {
    const find = (file: Partial<StoredFile>) => {
      uploads.find.mockResolvedValue([
        storedFile({ uploaded_by: 'user-1', linked_at: null, ...file }),
      ]);
      return facade.findNewImage('file-1', 'user-1');
    };

    it('takes an unused image of the uploader', async () => {
      await expect(find({})).resolves.toEqual({
        id: 'file-1',
        url: 'https://cdn/x.png',
      });
    });

    it.each([
      [ErrorCode.FILE_NOT_FOUND, { uploaded_by: 'user-2' }],
      [ErrorCode.FILE_NOT_FOUND, { uploaded_by: null }],
      [ErrorCode.UNSUPPORTED_FILE_TYPE, { url: null }],
      [ErrorCode.UNSUPPORTED_FILE_TYPE, { mime_type: 'video/mp4' }],
      [ErrorCode.FILE_ALREADY_USED, { linked_at: new Date() }],
    ])('answers %s for %p', async (error, file) => {
      await expect(find(file)).rejects.toThrow(errorWith(error));
    });
  });
});
