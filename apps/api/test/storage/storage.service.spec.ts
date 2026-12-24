import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { Logger } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import { FileVisibility } from '@repo/db';
import type { S3Adapter } from '../../src/storage/s3.adapter';
import type { StorageRepository } from '../../src/storage/storage.repository';
import { StorageService } from '../../src/storage/storage.service';
import type { FileToUpload } from '../../src/storage/storage.types';
import { errorWith } from '../helpers/error-with';
import { fileRow as file } from '../helpers/rows';

const PNG = Buffer.from('89504e470d0a1a0a0000000d', 'hex');
const MP4 = Buffer.from('\0\0\0\x18ftypmp42 and the rest', 'latin1');

const upload = (overrides: Partial<FileToUpload> = {}): FileToUpload => ({
  buffer: PNG,
  originalname: 'my cover.JPG',
  mimetype: 'image/jpeg',
  size: PNG.length,
  ...overrides,
});

describe('StorageService', () => {
  let service: StorageService;
  let repository: {
    create: jest.Mock;
    findById: jest.Mock;
    findByIdIncludingDeleted: jest.Mock;
    softDeleteMany: jest.Mock;
    hardDelete: jest.Mock;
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
      findByIdIncludingDeleted: jest.fn(),
      softDeleteMany: jest.fn(),
      hardDelete: jest.fn(),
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

  it('uploadLinkedImage counts as used at once and keeps no uploader', async () => {
    await expect(service.uploadLinkedImage(upload())).resolves.toEqual({
      id: 'file-1',
      url: 'https://cdn/x.png',
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        uploaded_by: null,
        linked_at: expect.any(Date) as Date,
      }),
    );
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

  describe('hardDelete', () => {
    it('removes the object from S3 before removing the row', async () => {
      repository.findByIdIncludingDeleted.mockResolvedValue(
        file({ key: '2026/08/abc.png' }),
      );
      const order: string[] = [];
      s3.delete.mockImplementation(() => {
        order.push('s3');
        return Promise.resolve();
      });
      repository.hardDelete.mockImplementation(() => {
        order.push('db');
        return Promise.resolve();
      });

      await service.hardDelete('file-id');

      expect(order).toEqual(['s3', 'db']);
      expect(s3.delete).toHaveBeenCalledWith('2026/08/abc.png');
    });

    it('finds the row even though it is soft-deleted', async () => {
      repository.findByIdIncludingDeleted.mockResolvedValue(
        file({ deleted_at: new Date() }),
      );

      await service.hardDelete('file-id');

      expect(repository.findById).not.toHaveBeenCalled();
    });

    it('keeps the row when the S3 delete fails, so the next run can retry', async () => {
      repository.findByIdIncludingDeleted.mockResolvedValue(file());
      s3.delete.mockRejectedValue(new Error('s3 down'));

      await expect(service.hardDelete('file-id')).rejects.toThrow('s3 down');
      expect(repository.hardDelete).not.toHaveBeenCalled();
    });

    it('throws missing resource for an unknown id', async () => {
      repository.findByIdIncludingDeleted.mockResolvedValue(null);

      await expect(service.hardDelete('file-id')).rejects.toThrow(
        errorWith(ErrorCode.FILE_NOT_FOUND),
      );
      expect(s3.delete).not.toHaveBeenCalled();
    });
  });
});
