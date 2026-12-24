import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '@repo/backend/errors';
import { ApiAdapter } from '../../src/api/api.adapter';
import { AppModule } from '../../src/app.module';
import { DatabaseService } from '../../src/database/database.service';
import { MultipartUploadsService } from '../../src/storage/multipart-uploads.service';
import { S3Adapter } from '../../src/storage/s3.adapter';
import { StorageRepository } from '../../src/storage/storage.repository';
import { errorWith } from '../helpers/error-with';

const HOUR = 60 * 60 * 1000;
const MB = 1024 * 1024;
const SIZE = 9 * MB; // Two parts.
const MP4 = Buffer.from('\0\0\0\x18ftypmp42', 'latin1');

/** Keeps the uploads and objects in memory, and answers as S3 does. */
class FakeS3 {
  uploads = new Set<string>();
  objects = new Set<string>();
  /** Runs while S3 puts the parts together. */
  duringComplete: () => Promise<void> = () => Promise.resolve();

  getBucket = () => 'bucket';
  startMultipartUpload = () => {
    const id = randomUUID();
    this.uploads.add(id);
    return Promise.resolve(id);
  };
  signPartUrl = () => Promise.resolve('https://part');
  completeMultipartUpload = async (ref: { key: string; uploadId: string }) => {
    if (!this.uploads.delete(ref.uploadId)) return 'gone';
    this.objects.add(ref.key);
    await this.duringComplete();
    return 'completed';
  };
  abortMultipartUpload = ({ uploadId }: { uploadId: string }) => {
    this.uploads.delete(uploadId);
    return Promise.resolve();
  };
  inspect = (key: string) =>
    Promise.resolve(this.objects.has(key) ? { size: SIZE, head: MP4 } : null);
  delete = (key: string) => {
    this.objects.delete(key);
    return Promise.resolve();
  };
}

describe('Multipart uploads (integration)', () => {
  let app: INestApplication;
  let prisma: DatabaseService['client'];
  let service: MultipartUploadsService;
  let files: StorageRepository;
  let s3: FakeS3;
  let user: string;
  const users: string[] = [];

  beforeAll(async () => {
    s3 = new FakeS3();
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(S3Adapter)
      .useValue(s3)
      .overrideProvider(ApiAdapter)
      .useValue({})
      .compile();
    app = fixture.createNestApplication();
    await app.init();
    prisma = fixture.get(DatabaseService).client;
    service = fixture.get(MultipartUploadsService, { strict: false });
    files = fixture.get(StorageRepository, { strict: false });
  });

  beforeEach(() => {
    user = randomUUID();
    users.push(user);
    s3.uploads.clear();
    s3.objects.clear();
    s3.duringComplete = () => Promise.resolve();
  });

  afterAll(async () => {
    await prisma.fileMetadata.deleteMany({
      where: { uploaded_by: { in: users } },
    });
    await app.close();
  });

  const start = async () =>
    (await service.start({ name: 'a.mp4', size: SIZE }, user)).id;
  const startWithParts = async () => {
    const id = await start();
    await service.recordParts(
      id,
      [1, 2].map((part_number) => ({ part_number, etag: `e${part_number}` })),
      user,
    );
    return id;
  };
  const makeIdle = (id: string, hours = 4) =>
    prisma.multiPartUpload.update({
      where: { file_id: id },
      data: { last_activity_at: new Date(Date.now() - hours * HOUR) },
    });
  const row = (id: string) => prisma.fileMetadata.findUnique({ where: { id } });

  it('hides the file from everything else until it is ready', async () => {
    const id = await startWithParts();

    await expect(files.findById(id)).resolves.toBeNull();
    await expect(files.findClaimable([id], [])).resolves.toEqual([]);
    await expect(files.softDeleteMany([id])).resolves.toEqual([]);

    await service.complete(id, user);

    await expect(files.findById(id)).resolves.toMatchObject({ id });
    await expect(files.findClaimable([id], [])).resolves.toHaveLength(1);
    await expect(
      prisma.multiPartUpload.count({ where: { file_id: id } }),
    ).resolves.toBe(0);
  });

  it('keeps a slow upload that is older than unused files may be', async () => {
    const id = await start();
    await prisma.fileMetadata.update({
      where: { id },
      data: { created_at: new Date(0) },
    });

    await files.softDeleteUnlinked(new Date(1));
    await expect(row(id)).resolves.toMatchObject({ deleted_at: null });
  });

  it('shows an upload to its uploader only', async () => {
    const id = await startWithParts();
    const other = randomUUID();

    for (const call of [
      () => service.get(id, other),
      () => service.signParts(id, [1], other),
      () => service.recordParts(id, [{ part_number: 1, etag: 'e' }], other),
      () => service.complete(id, other),
      () => service.abort(id, other),
    ]) {
      await expect(call()).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_NOT_FOUND),
      );
    }
  });

  it('allows 10 open uploads, also when they start at once', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 13 }, () => start()),
    );

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(
      10,
    );
    expect(s3.uploads.size).toBe(10);
  });

  it('replaces the longest idle upload when there are 10', async () => {
    const ids = await Promise.all(Array.from({ length: 10 }, () => start()));
    const [oldest = '', idle = ''] = ids;
    await makeIdle(oldest, 3);
    await makeIdle(idle, 2);

    const both = await Promise.all([start(), start()]);

    await expect(row(oldest)).resolves.toBeNull();
    await expect(row(idle)).resolves.toBeNull();
    await expect(row(both[0])).resolves.not.toBeNull();
    expect(s3.uploads.size).toBe(10);
    await expect(start()).rejects.toThrow(
      errorWith(ErrorCode.UPLOAD_LIMIT_REACHED),
    );
  });

  it('records the same parts at the same time, and the later ETag wins', async () => {
    const id = await start();
    const record = (etag: string, numbers: number[]) =>
      service.recordParts(
        id,
        numbers.map((part_number) => ({ part_number, etag })),
        user,
      );

    await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        record(`e${i}`, i % 2 ? [1, 2] : [2, 1]),
      ),
    );
    await record('last', [2]);

    const parts = await prisma.uploadedPart.findMany({
      where: { file_id: id },
      orderBy: { part_number: 'asc' },
    });
    expect(parts).toHaveLength(2);
    expect(parts[1]?.etag).toBe('last');
  });

  it('answers a part of an upload that is cancelled meanwhile', async () => {
    const id = await start();
    const parts = [{ part_number: 1, etag: 'e' }];

    const results = await Promise.allSettled([
      ...Array.from({ length: 5 }, () => service.recordParts(id, parts, user)),
      service.abort(id, user),
    ]);

    for (const result of results) {
      if (result.status === 'rejected') {
        expect(result.reason).toEqual(errorWith(ErrorCode.UPLOAD_NOT_FOUND));
      }
    }
    await expect(row(id)).resolves.toBeNull();
  });

  it('answers many calls to complete with one file', async () => {
    const id = await startWithParts();

    const done = await Promise.all(
      Array.from({ length: 5 }, () => service.complete(id, user)),
    );

    expect(new Set(done.map((file) => file.id))).toEqual(new Set([id]));
    expect(s3.objects.size).toBe(1);
  });

  it('discards an idle upload, once', async () => {
    const [idle, active] = [await startWithParts(), await startWithParts()];
    await makeIdle(idle);
    await makeIdle(active, 3.9);

    await expect(service.discardIdle()).resolves.toEqual({
      removed: 1,
      failed: 0,
    });
    await expect(row(idle)).resolves.toBeNull();
    await expect(row(active)).resolves.not.toBeNull();
    expect(s3.uploads.size).toBe(1);
    await expect(service.discardIdle()).resolves.toMatchObject({ removed: 0 });
  });

  it('discards more idle uploads than fit in one page', async () => {
    const at = new Date(Date.now() - 5 * HOUR);
    const ids = Array.from({ length: 250 }, () => randomUUID());
    await prisma.fileMetadata.createMany({
      data: ids.map((id) => ({
        id,
        name: 'a.mp4',
        size: 1n,
        key: `private/${id}.mp4`,
        bucket: 'bucket',
        mime_type: 'video/mp4',
        visibility: 'private' as const,
        status: 'uploading' as const,
        uploaded_by: user,
      })),
    });
    await prisma.multiPartUpload.createMany({
      data: ids.map((id) => ({
        file_id: id,
        s3_upload_id: id,
        part_size: 8 * MB,
        last_activity_at: at,
      })),
    });

    await expect(service.discardIdle()).resolves.toEqual({
      removed: 250,
      failed: 0,
    });
  });

  it('refuses to go on with an idle upload before the job ran', async () => {
    const id = await startWithParts();
    await makeIdle(id);

    await expect(service.signParts(id, [1], user)).rejects.toThrow(
      errorWith(ErrorCode.UPLOAD_NOT_FOUND),
    );
    await expect(service.complete(id, user)).rejects.toThrow(
      errorWith(ErrorCode.UPLOAD_NOT_FOUND),
    );
  });

  it('never discards an upload that is being completed', async () => {
    const id = await startWithParts();
    await makeIdle(id, 3.9);
    s3.duringComplete = async () => {
      await service.discardIdle();
    };

    await service.complete(id, user);

    expect(s3.objects.size).toBe(1);
    await expect(row(id)).resolves.toMatchObject({ status: 'ready' });
  });

  it('leaves no object when it is cancelled while it is being completed', async () => {
    const id = await startWithParts();
    s3.duringComplete = () => service.abort(id, user);

    await expect(service.complete(id, user)).rejects.toThrow(
      errorWith(ErrorCode.UPLOAD_NOT_FOUND),
    );
    expect(s3.objects.size).toBe(0);
    await expect(row(id)).resolves.toBeNull();
  });

  it('removes what a stopped process left behind', async () => {
    const id = await startWithParts();
    await prisma.multiPartUpload.update({
      where: { file_id: id },
      data: { aborting_at: new Date(0) },
    });
    await makeIdle(id);

    await service.discardIdle();
    await expect(row(id)).resolves.toBeNull();
  });
});
