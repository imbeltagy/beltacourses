import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { Logger } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import type { FileToUpload } from '@repo/backend/multipart';
import { FileVisibility } from '../../generated/prisma/client';
import type { S3Adapter } from '../../src/storage/s3.adapter';
import type { StorageRepository } from '../../src/storage/storage.repository';
import { StorageService } from '../../src/storage/storage.service';
import { errorWith } from '../helpers/error-with';
import { fileRow as file } from '../helpers/rows';

const PNG = Buffer.from('89504e470d0a1a0a0000000d', 'hex');
const MP4 = Buffer.from('\0\0\0\x18ftypmp42 and the rest', 'latin1');

const upload = (overrides: Partial<FileToUpload> = {}): FileToUpload => ({
  buffer: PNG,
  originalname: 'my cover.JPG',
  size: PNG.length,
  ...overrides,
});

describe('StorageService', () => {
  let service: StorageService;
  let repository: {
    create: jest.Mock;
    findById: jest.Mock;
    softDeleteMany: jest.Mock;
    findClaimable: jest.Mock;
    claim: jest.Mock;
    link: jest.Mock;
    release: jest.Mock;
  };
  let s3: {
    upload: jest.Mock;
    delete: jest.Mock;
    signUrl: jest.Mock;
    getUrl: jest.Mock;
    getBucket: jest.Mock;
  };

  beforeEach(() => {
    repository = {
      create: jest.fn().mockResolvedValue(file()),
      findById: jest.fn(),
      softDeleteMany: jest.fn(),
      findClaimable: jest.fn(),
      claim: jest.fn((ids: string[]) =>
        Promise.resolve(ids.map((id) => ({ id, fresh: true }))),
      ),
      link: jest.fn(),
      release: jest.fn(),
    };
    s3 = {
      upload: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
      signUrl: jest.fn().mockResolvedValue('https://signed'),
      getUrl: jest.fn((key: string) => `https://my-bucket.s3.r.example/${key}`),
      getBucket: jest.fn(() => 'my-bucket'),
    };
    service = new StorageService(
      repository as unknown as StorageRepository,
      s3 as unknown as S3Adapter,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  describe('uploadImages', () => {
    it('sends the object to S3 before writing metadata', async () => {
      await service.uploadImages([upload()], 'user-1');

      expect(s3.upload.mock.invocationCallOrder[0]).toBeLessThan(
        repository.create.mock.invocationCallOrder[0] as number,
      );
    });

    it('saves a public, unlinked file with the real type and its uploader', async () => {
      await service.uploadImages([upload()], 'user-1');

      const [data] = repository.create.mock.calls[0] as [{ key: string }];
      expect(data).toEqual({
        key: expect.stringMatching(
          /^public\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/,
        ) as string,
        url: `https://my-bucket.s3.r.example/${data.key}`,
        name: 'my cover.JPG',
        size: PNG.length,
        mime_type: 'image/png',
        bucket: 'my-bucket',
        visibility: FileVisibility.public,
        uploaded_by: 'user-1',
        linked_at: null,
      });
      expect(s3.upload).toHaveBeenCalledWith({
        key: data.key,
        body: PNG,
        size: PNG.length,
        contentType: 'image/png',
      });
    });

    it('returns one { id, url } per file, in input order', async () => {
      repository.create
        .mockResolvedValueOnce(file({ id: 'first', url: 'url-1' }))
        .mockResolvedValueOnce(file({ id: 'second', url: 'url-2' }));

      await expect(
        service.uploadImages([upload(), upload()], 'user-1'),
      ).resolves.toEqual([
        { id: 'first', url: 'url-1' },
        { id: 'second', url: 'url-2' },
      ]);
    });

    it.each([
      ['an SVG', Buffer.from('<svg onload="alert(1)">')],
      ['a video', MP4],
      ['an empty file', Buffer.alloc(0)],
    ])('refuses %s and uploads none of the files', async (_, buffer) => {
      await expect(
        service.uploadImages([upload(), upload({ buffer })], 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.UNSUPPORTED_FILE_TYPE));
      expect(s3.upload).not.toHaveBeenCalled();
    });

    it('deletes the orphaned object and rethrows when the metadata write fails', async () => {
      repository.create.mockRejectedValue(new Error('db down'));

      await expect(service.uploadImages([upload()], 'user-1')).rejects.toThrow(
        'db down',
      );

      const [{ key }] = s3.upload.mock.calls[0] as [{ key: string }];
      expect(s3.delete).toHaveBeenCalledWith(key);
    });

    it('still rethrows the original error when the cleanup delete also fails, and logs the orphan', async () => {
      const logged = jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined);
      repository.create.mockRejectedValue(new Error('db down'));
      s3.delete.mockRejectedValue(new Error('s3 down'));

      // The caller must still see the real cause, not the cleanup failure.
      await expect(service.uploadImages([upload()], 'user-1')).rejects.toThrow(
        'db down',
      );

      const [{ key }] = s3.upload.mock.calls[0] as [{ key: string }];
      expect(logged).toHaveBeenCalledWith(
        `Orphaned S3 object left behind at key ${key}`,
        expect.any(Error),
      );
    });
  });

  describe('uploadForwardedImage', () => {
    it('stores it under the given id, unlinked and without an uploader', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.uploadForwardedImage('id-1', upload()),
      ).resolves.toEqual({ id: 'file-1', url: 'https://cdn/x.png' });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'id-1',
          uploaded_by: null,
          linked_at: null,
        }),
      );
    });

    it('stores nothing when the id is there already', async () => {
      repository.findById.mockResolvedValue(file({ id: 'id-1' }));

      await service.uploadForwardedImage('id-1', upload());

      expect(s3.upload).not.toHaveBeenCalled();
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('claim', () => {
    const request = {
      user_id: 'user-1',
      purpose: 'avatar' as const,
      type: 'image' as const,
      at: new Date(),
    };
    const own = file({ uploaded_by: 'user-1', linked_at: null });
    const claimedAs = (claimed_for: string) =>
      file({ claimed_by: 'user-1', claimed_for });
    const byId = (row: ReturnType<typeof file> | undefined) => {
      repository.findClaimable.mockResolvedValue(row ? [row] : []);
      return service.claim({ ...request, ids: ['file-1'] });
    };

    it.each([
      ['an unused upload', own],
      ['one claimed before', claimedAs('avatar')],
    ])('takes %s', async (_, row) => {
      await expect(byId(row)).resolves.toEqual([
        { id: 'file-1', url: 'https://cdn/x.png', fresh: true },
      ]);
      expect(repository.claim).toHaveBeenCalledWith(['file-1'], {
        userId: 'user-1',
        purpose: 'avatar',
        at: request.at,
      });
    });

    it.each([
      ['unknown', undefined],
      ['of someone else', file({ uploaded_by: 'user-2' })],
      ['forwarded from a sign-up', file({ uploaded_by: null })],
      ['released', file({ uploaded_by: 'user-1', deleted_at: new Date() })],
    ])('answers not found for a file that is %s', async (_, row) => {
      await expect(byId(row)).rejects.toThrow(
        errorWith(ErrorCode.FILE_NOT_FOUND),
      );
      expect(repository.claim).not.toHaveBeenCalled();
    });

    it.each([
      { url: null, visibility: 'private' as const, mime_type: 'video/mp4' },
      { mime_type: 'application/pdf' },
    ])('refuses %j as an image', async (overrides) => {
      await expect(
        byId(file({ uploaded_by: 'user-1', ...overrides })),
      ).rejects.toThrow(errorWith(ErrorCode.UNSUPPORTED_FILE_TYPE));
    });

    it('takes a private MP4 as a video, not an image', async () => {
      repository.findClaimable.mockResolvedValue([own]);

      await expect(
        service.claim({ ...request, type: 'video', ids: ['file-1'] }),
      ).rejects.toThrow(errorWith(ErrorCode.UNSUPPORTED_FILE_TYPE));
    });

    it('leaves out by url what cannot be claimed', async () => {
      repository.findClaimable.mockResolvedValue([
        { ...own, id: 'mine', url: 'a' },
        { ...own, id: 'other', url: 'b', uploaded_by: 'user-2' },
        { ...claimedAs('avatar'), id: 'avatar', url: 'c' },
        { ...own, id: 'old', url: 'd', linked_at: new Date() },
      ]);

      const taken = await service.claim({
        ...request,
        purpose: 'course',
        urls: ['a', 'b', 'c', 'd'],
      });

      expect(taken.map(({ id }) => id)).toEqual(['mine', 'old']);
    });

    it('claims nothing when nothing matches', async () => {
      repository.findClaimable.mockResolvedValue([]);

      await expect(service.claim({ ...request, urls: ['x'] })).resolves.toEqual(
        [],
      );
      expect(repository.claim).not.toHaveBeenCalled();
    });
  });

  it('lets who claimed a private file still read it', async () => {
    const row = file({
      visibility: FileVisibility.private,
      claimed_by: 'user-1',
    });
    repository.findById.mockResolvedValue(row);

    await expect(service.getById('file-1', 'user-1')).resolves.toBe(row);
  });

  describe('uploadVideo', () => {
    let folder: string;

    const onDisk = async (content: Buffer) => {
      const path = join(folder, 'upload');
      await writeFile(path, content);
      return { path, originalname: 'lesson.mov', size: content.length };
    };

    beforeEach(async () => {
      folder = await mkdtemp(join(tmpdir(), 'storage-spec-'));
    });

    afterEach(() => rm(folder, { recursive: true }));

    it('streams a private file that has no url, then clears the disk', async () => {
      s3.upload.mockImplementation(async ({ body }: { body: Readable }) => {
        const chunks = await body.toArray();
        expect(Buffer.concat(chunks as Buffer[])).toEqual(MP4);
      });

      await service.uploadVideo(await onDisk(MP4), 'user-1');

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          key: expect.stringMatching(/^private\/.*\.mp4$/) as string,
          url: null,
          mime_type: 'video/mp4',
          size: MP4.length,
          visibility: FileVisibility.private,
          uploaded_by: 'user-1',
          linked_at: null,
        }),
      );
      await expect(readdir(folder)).resolves.toEqual([]);
    });

    it('refuses what is not an MP4, and clears the disk', async () => {
      await expect(
        service.uploadVideo(await onDisk(PNG), 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.UNSUPPORTED_FILE_TYPE));
      expect(s3.upload).not.toHaveBeenCalled();
      await expect(readdir(folder)).resolves.toEqual([]);
    });

    it('clears the disk when S3 fails', async () => {
      s3.upload.mockImplementation(async ({ body }: { body: Readable }) => {
        await body.toArray();
        throw new Error('s3 down');
      });

      await expect(
        service.uploadVideo(await onDisk(MP4), 'user-1'),
      ).rejects.toThrow('s3 down');
      await expect(readdir(folder)).resolves.toEqual([]);
    });
  });

  describe('getById', () => {
    it('returns a public file to anyone', async () => {
      const row = file();
      repository.findById.mockResolvedValue(row);

      await expect(service.getById('file-1', 'user-2')).resolves.toBe(row);
    });

    it('returns a private file only to its uploader', async () => {
      const row = file({
        visibility: FileVisibility.private,
        uploaded_by: 'user-1',
      });
      repository.findById.mockResolvedValue(row);

      await expect(service.getById('file-1', 'user-1')).resolves.toBe(row);
      await expect(service.getById('file-1', 'user-2')).rejects.toThrow(
        errorWith(ErrorCode.FILE_NOT_FOUND),
      );
    });

    it('throws when the repository finds nothing', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.getById('file-1', 'user-1')).rejects.toThrow(
        errorWith(ErrorCode.FILE_NOT_FOUND),
      );
    });
  });

  describe('signPlaybackUrl', () => {
    it('signs for 15 minutes by default', async () => {
      repository.findById.mockResolvedValue(file({ key: 'private/a.mp4' }));
      const before = Date.now();

      const { url, expires_at } = await service.signPlaybackUrl('file-1');

      expect(url).toBe('https://signed');
      expect(s3.signUrl).toHaveBeenCalledWith('private/a.mp4', 900);
      expect(expires_at.getTime() - before).toBeGreaterThanOrEqual(900_000);
      expect(expires_at.getTime() - Date.now()).toBeLessThanOrEqual(900_000);
    });

    it('throws for a deleted file', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.signPlaybackUrl('file-1')).rejects.toThrow(
        errorWith(ErrorCode.FILE_NOT_FOUND),
      );
    });
  });

  describe('softDeleteMany', () => {
    it('returns only the ids that transitioned', async () => {
      repository.softDeleteMany.mockResolvedValue([
        file({ id: 'a' }),
        file({ id: 'c' }),
      ]);

      await expect(service.softDeleteMany(['a', 'b', 'c'])).resolves.toEqual([
        'a',
        'c',
      ]);
    });

    it('does not throw when every id is unknown', async () => {
      repository.softDeleteMany.mockResolvedValue([]);

      await expect(service.softDeleteMany(['nope'])).resolves.toEqual([]);
    });
  });
});
