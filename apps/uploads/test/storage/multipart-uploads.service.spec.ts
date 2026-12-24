import { Logger } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import { FileStatus, FileVisibility } from '../../generated/prisma/client';
import type { MultipartUploadsRepository } from '../../src/storage/multipart-uploads.repository';
import { MultipartUploadsService } from '../../src/storage/multipart-uploads.service';
import type { FileWithUpload } from '../../src/storage/multipart-uploads.types';
import type { S3Adapter } from '../../src/storage/s3.adapter';
import { errorWith } from '../helpers/error-with';
import { fileRow } from '../helpers/rows';

const MB = 1024 * 1024;
const MP4 = Buffer.from('\0\0\0\x18ftypmp42', 'latin1');
const REF = { key: 'private/a.mp4', uploadId: 's3-1' };
const ready = fileRow({ name: 'a.mp4', url: null });

/** 20 MB in parts of 8, 8 and 4 MB. */
const upload = (
  parts = [1, 2, 3],
  overrides: Partial<FileWithUpload['multipart_upload']> = {},
): FileWithUpload => ({
  ...fileRow({
    key: REF.key,
    size: BigInt(20 * MB),
    status: FileStatus.uploading,
    visibility: FileVisibility.private,
    uploaded_by: 'user-1',
  }),
  multipart_upload: {
    file_id: 'file-1',
    s3_upload_id: REF.uploadId,
    part_size: 8 * MB,
    last_activity_at: new Date(),
    aborting_at: null,
    parts: parts.map((part_number) => ({
      file_id: 'file-1',
      part_number,
      etag: `etag-${part_number}`,
    })),
    ...overrides,
  },
});

describe('MultipartUploadsService', () => {
  const repository = {
    create: jest.fn(),
    findOfUser: jest.fn(),
    touch: jest.fn(),
    saveParts: jest.fn(),
    markReady: jest.fn(),
    markAborting: jest.fn(),
    forgetParts: jest.fn(),
    findIdle: jest.fn(),
    takeIdle: jest.fn(),
    remove: jest.fn(),
  };
  const s3 = {
    getBucket: jest.fn(() => 'bucket'),
    startMultipartUpload: jest.fn(),
    signPartUrl: jest.fn(),
    completeMultipartUpload: jest.fn(),
    abortMultipartUpload: jest.fn(),
    inspect: jest.fn(),
    delete: jest.fn(),
  };
  let service: MultipartUploadsService;

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    s3.getBucket.mockReturnValue('bucket');
    s3.startMultipartUpload.mockResolvedValue('s3-1');
    s3.signPartUrl.mockResolvedValue('https://part');
    s3.completeMultipartUpload.mockResolvedValue('completed');
    s3.abortMultipartUpload.mockResolvedValue(undefined);
    s3.inspect.mockResolvedValue({ size: 20 * MB, head: MP4 });
    repository.create.mockResolvedValue({ id: 'file-1' });
    repository.findOfUser.mockResolvedValue(upload());
    repository.touch.mockResolvedValue(true);
    repository.takeIdle.mockResolvedValue(true);
    repository.saveParts.mockResolvedValue(true);
    repository.markReady.mockResolvedValue(ready);
    repository.markAborting.mockResolvedValue(true);
    service = new MultipartUploadsService(
      repository as unknown as MultipartUploadsRepository,
      s3 as unknown as S3Adapter,
    );
  });

  describe('start', () => {
    it('stores a private MP4 of the caller', async () => {
      await expect(
        service.start({ name: 'a.mp4', size: 5 * 1024 ** 3 }, 'user-1'),
      ).resolves.toEqual({ id: 'file-1', part_size: 8 * MB });
      expect(repository.create).toHaveBeenCalledWith({
        file: {
          name: 'a.mp4',
          size: BigInt(5 * 1024 ** 3),
          key: expect.stringMatching(/^private\/.*\.mp4$/) as string,
          bucket: 'bucket',
          mime_type: 'video/mp4',
          uploaded_by: 'user-1',
        },
        s3_upload_id: 's3-1',
        part_size: 8 * MB,
      });
    });

    it('refuses more than 5 GB', async () => {
      await expect(
        service.start({ name: 'a.mp4', size: 5 * 1024 ** 3 + 1 }, 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.PAYLOAD_TOO_LARGE));
      expect(s3.startMultipartUpload).not.toHaveBeenCalled();
    });

    it('leaves nothing on S3 when the caller has too many', async () => {
      repository.create.mockResolvedValue(null);

      await expect(
        service.start({ name: 'a.mp4', size: 1 }, 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.UPLOAD_LIMIT_REACHED));
      expect(s3.abortMultipartUpload).toHaveBeenCalledTimes(1);
    });

    it('removes the upload that gave way, and starts also when that fails', async () => {
      const replaced = { id: 'old', key: 'private/old.mp4', uploadId: 's3-0' };
      repository.create.mockResolvedValue({ id: 'file-1', replaced });
      const start = () => service.start({ name: 'a.mp4', size: 1 }, 'user-1');

      await expect(start()).resolves.toMatchObject({ id: 'file-1' });
      expect(s3.delete).toHaveBeenCalledWith(replaced.key);
      expect(repository.remove).toHaveBeenCalledWith('old');

      s3.abortMultipartUpload.mockRejectedValueOnce(new Error('s3 down'));
      await expect(start()).resolves.toMatchObject({ id: 'file-1' });
    });

    it('leaves nothing on S3 when the database fails', async () => {
      repository.create.mockRejectedValue(new Error('db down'));

      await expect(
        service.start({ name: 'a.mp4', size: 1 }, 'user-1'),
      ).rejects.toThrow('db down');
      expect(s3.abortMultipartUpload).toHaveBeenCalledTimes(1);
    });
  });

  describe('get', () => {
    it.each([
      ['unknown', null],
      ['being removed', upload([], { aborting_at: new Date() })],
      ['idle for 4 hours', upload([], { last_activity_at: new Date(0) })],
    ])('does not find one that is %s', async (_, found) => {
      repository.findOfUser.mockResolvedValue(found);
      await expect(service.get('file-1', 'user-1')).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_NOT_FOUND),
      );
    });

    it('finds the file of a finished one', async () => {
      const file = { ...ready, multipart_upload: null };
      repository.findOfUser.mockResolvedValue(file);
      await expect(service.get('file-1', 'user-1')).resolves.toBe(file);
    });
  });

  describe('parts', () => {
    it('signs each with its own size', async () => {
      await expect(
        service.signParts('file-1', [1, 3], 'user-1'),
      ).resolves.toEqual([
        { part_number: 1, url: 'https://part' },
        { part_number: 3, url: 'https://part' },
      ]);
      const sizes = s3.signPartUrl.mock.calls.map(
        ([, part]: [unknown, unknown]) => part,
      );
      expect(sizes).toEqual([
        { part_number: 1, size: 8 * MB },
        { part_number: 3, size: 4 * MB },
      ]);
    });

    it('refuses a part after the last one', async () => {
      await expect(service.signParts('file-1', [4], 'user-1')).rejects.toThrow(
        errorWith(ErrorCode.VALIDATION_FAILED),
      );
      await expect(
        service.recordParts('file-1', [{ part_number: 4, etag: 'e' }], 'u'),
      ).rejects.toThrow(errorWith(ErrorCode.VALIDATION_FAILED));
    });

    it('neither signs nor records once the upload ran out', async () => {
      repository.touch.mockResolvedValue(false);
      repository.saveParts.mockResolvedValue(false);

      await expect(service.signParts('file-1', [1], 'user-1')).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_NOT_FOUND),
      );
      await expect(
        service.recordParts('file-1', [{ part_number: 1, etag: 'e' }], 'u'),
      ).rejects.toThrow(errorWith(ErrorCode.UPLOAD_NOT_FOUND));
    });
  });

  describe('complete', () => {
    const complete = () => service.complete('file-1', 'user-1');

    it('puts the parts together and makes the file ready', async () => {
      await expect(complete()).resolves.toBe(ready);
      expect(s3.completeMultipartUpload).toHaveBeenCalledWith(
        REF,
        upload().multipart_upload?.parts,
      );
    });

    it('answers a repeat with the same file', async () => {
      repository.findOfUser.mockResolvedValue({
        ...ready,
        multipart_upload: null,
      });
      await expect(complete()).resolves.toMatchObject({ id: 'file-1' });
      expect(s3.completeMultipartUpload).not.toHaveBeenCalled();
    });

    it('refuses while a part is missing, and keeps the rest', async () => {
      repository.findOfUser.mockResolvedValue(upload([1, 3]));
      await expect(complete()).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_INCOMPLETE),
      );
      expect(repository.remove).not.toHaveBeenCalled();
    });

    it('forgets the parts when S3 does not take them, so they can be sent again', async () => {
      s3.completeMultipartUpload.mockResolvedValue('invalid_parts');
      await expect(complete()).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_INCOMPLETE),
      );
      expect(repository.forgetParts).toHaveBeenCalledWith('file-1');
    });

    it('goes on when S3 had completed it before a crash', async () => {
      s3.completeMultipartUpload.mockResolvedValue('gone');
      await expect(complete()).resolves.toBe(ready);
    });

    it.each([
      [ErrorCode.UPLOAD_SIZE_MISMATCH, { size: 20 * MB + 1, head: MP4 }],
      [
        ErrorCode.UNSUPPORTED_FILE_TYPE,
        { size: 20 * MB, head: Buffer.from('not a video!') },
      ],
    ])('removes everything on %s', async (code, object) => {
      s3.inspect.mockResolvedValue(object);
      await expect(complete()).rejects.toThrow(errorWith(code));
      expect(s3.delete).toHaveBeenCalledWith(REF.key);
      expect(repository.remove).toHaveBeenCalledWith('file-1');
      expect(repository.markReady).not.toHaveBeenCalled();
    });

    it('answers with the file when another call was faster', async () => {
      repository.markReady.mockResolvedValue(null);
      repository.findOfUser
        .mockResolvedValueOnce(upload())
        .mockResolvedValueOnce({ ...ready, multipart_upload: null });

      await expect(complete()).resolves.toMatchObject({ id: 'file-1' });
      expect(s3.delete).not.toHaveBeenCalled();
    });

    it('removes the object when the upload was cancelled meanwhile', async () => {
      repository.markReady.mockResolvedValue(null);
      repository.findOfUser
        .mockResolvedValueOnce(upload())
        .mockResolvedValueOnce(null);

      await expect(complete()).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_NOT_FOUND),
      );
      expect(s3.delete).toHaveBeenCalledWith(REF.key);
    });
  });

  describe('abort', () => {
    it('removes the parts, the object and the rows', async () => {
      await service.abort('file-1', 'user-1');

      expect(s3.abortMultipartUpload).toHaveBeenCalledWith(REF);
      expect(s3.delete).toHaveBeenCalledWith(REF.key);
      expect(repository.remove).toHaveBeenCalledWith('file-1');
    });

    it('never touches the object of a file that got ready', async () => {
      repository.markAborting.mockResolvedValue(false);

      await service.abort('file-1', 'user-1');

      expect(s3.delete).not.toHaveBeenCalled();
      expect(repository.remove).not.toHaveBeenCalled();
    });
  });

  describe('discardIdle', () => {
    const removal = (id: string) => ({ id, ...REF });

    it('goes through every page, also when one upload fails', async () => {
      repository.findIdle
        .mockResolvedValueOnce([removal('a'), removal('b')])
        .mockResolvedValueOnce([removal('c')])
        .mockResolvedValueOnce([]);
      s3.abortMultipartUpload.mockRejectedValueOnce(new Error('s3 down'));

      await expect(service.discardIdle()).resolves.toEqual({
        removed: 2,
        failed: 1,
      });
      expect(repository.findIdle).toHaveBeenLastCalledWith(
        expect.objectContaining({ after: 'c' }),
      );
      expect(repository.remove.mock.calls).toEqual([['b'], ['c']]);
    });

    it('leaves an upload that went on meanwhile', async () => {
      repository.findIdle
        .mockResolvedValueOnce([removal('a')])
        .mockResolvedValueOnce([]);
      repository.takeIdle.mockResolvedValue(false);

      await expect(service.discardIdle()).resolves.toEqual({
        removed: 0,
        failed: 0,
      });
      expect(s3.delete).not.toHaveBeenCalled();
    });

    it('stops when nothing works', async () => {
      repository.findIdle.mockResolvedValue([removal('a')]);
      s3.abortMultipartUpload.mockRejectedValue(new Error('s3 down'));

      await expect(service.discardIdle()).resolves.toEqual({
        removed: 0,
        failed: 1,
      });
    });
  });
});
