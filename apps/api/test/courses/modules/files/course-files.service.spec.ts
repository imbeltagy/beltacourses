import { ErrorCode } from '@repo/backend/errors';
import { CourseFilesService } from '../../../../src/courses/modules/files/course-files.service';
import type { StorageFacade } from '../../../../src/storage/storage.facade';
import { errorWith } from '../../../helpers/error-with';
import { storedFile } from '../../../helpers/rows';

const image = storedFile({ uploaded_by: 'user-1' });
const video = storedFile({
  url: null,
  mime_type: 'video/mp4',
  visibility: 'private',
  uploaded_by: 'user-1',
});

describe('CourseFilesService', () => {
  const storage = { findByIds: jest.fn(), findByUrls: jest.fn() };
  const service = new CourseFilesService(storage as unknown as StorageFacade);

  it('returns the id and url of a thumbnail', async () => {
    storage.findByIds.mockResolvedValue([image]);

    await expect(service.findThumbnail('file-1', 'user-1')).resolves.toEqual({
      id: 'file-1',
      url: 'https://cdn/x.png',
    });
  });

  it('accepts an uploaded video', async () => {
    storage.findByIds.mockResolvedValue([video]);

    await expect(
      service.assertVideo('file-1', 'user-1'),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['unknown', []],
    ['of someone else', [{ ...image, uploaded_by: 'user-2' }]],
    ['without an uploader', [{ ...image, uploaded_by: null }]],
  ])('answers not found for a file that is %s', async (_, files) => {
    storage.findByIds.mockResolvedValue(files);

    await expect(service.findThumbnail('file-1', 'user-1')).rejects.toThrow(
      errorWith(ErrorCode.FILE_NOT_FOUND),
    );
    await expect(service.assertVideo('file-1', 'user-1')).rejects.toThrow(
      errorWith(ErrorCode.FILE_NOT_FOUND),
    );
  });

  it('refuses a video as a thumbnail and an image as a video', async () => {
    storage.findByIds.mockResolvedValue([video]);
    await expect(service.findThumbnail('file-1', 'user-1')).rejects.toThrow(
      errorWith(ErrorCode.UNSUPPORTED_FILE_TYPE),
    );

    storage.findByIds.mockResolvedValue([image]);
    await expect(service.assertVideo('file-1', 'user-1')).rejects.toThrow(
      errorWith(ErrorCode.UNSUPPORTED_FILE_TYPE),
    );
  });

  it('reads the images of a text and keeps only uploads of the caller', async () => {
    storage.findByUrls.mockResolvedValue([
      storedFile({
        id: 'mine',
        url: 'https://cdn/a.png',
        uploaded_by: 'user-1',
      }),
      storedFile({
        id: 'other',
        url: 'https://cdn/b.png',
        uploaded_by: 'user-2',
      }),
      storedFile({
        id: 'pdf',
        url: 'https://cdn/c.png',
        uploaded_by: 'user-1',
        mime_type: 'application/pdf',
      }),
    ]);
    const urls = [
      'https://cdn/a.png',
      'https://cdn/b.png',
      'https://cdn/c.png',
    ];

    await expect(
      service.readImages(urls.map((url) => `![](${url})`).join(' '), 'user-1'),
    ).resolves.toEqual({
      urls,
      uploads: [{ id: 'mine', url: 'https://cdn/a.png' }],
    });
    expect(storage.findByUrls).toHaveBeenCalledWith(urls);
  });

  it('asks nothing for a text without images', async () => {
    storage.findByUrls.mockClear();

    await expect(service.readImages('text', 'user-1')).resolves.toEqual({
      urls: [],
      uploads: [],
    });
    expect(storage.findByUrls).not.toHaveBeenCalled();
  });

  it('reads nothing from a text left out, and no image from a cleared one', async () => {
    await expect(service.readImages(undefined, 'user-1')).resolves.toBe(
      undefined,
    );
    await expect(service.readImages(null, 'user-1')).resolves.toEqual({
      urls: [],
      uploads: [],
    });
  });
});
