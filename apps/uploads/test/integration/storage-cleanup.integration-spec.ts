import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FileVisibility } from '../../generated/prisma/client';
import { ApiAdapter } from '../../src/api/api.adapter';
import { AppModule } from '../../src/app.module';
import { DatabaseService } from '../../src/database/database.service';
import { S3Adapter } from '../../src/storage/s3.adapter';
import { StorageProcessor } from '../../src/storage/storage.processor';
import { StorageRepository } from '../../src/storage/storage.repository';

const UPLOADER = randomUUID();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms);

describe('Storage clean-up (integration)', () => {
  let app: INestApplication;
  let prisma: DatabaseService['client'];
  let processor: StorageProcessor;
  let repository: StorageRepository;
  const s3 = { delete: jest.fn() };
  /** What the API delivers when it is asked to. */
  let waiting: (() => Promise<void>)[] = [];
  const api = {
    deliverWaitingEvents: jest.fn(async () => {
      for (const deliver of waiting.splice(0)) await deliver();
    }),
  };

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(S3Adapter)
      .useValue(s3)
      .overrideProvider(ApiAdapter)
      .useValue(api)
      .compile();
    app = fixture.createNestApplication();
    await app.init();

    prisma = fixture.get(DatabaseService).client;
    processor = fixture.get(StorageProcessor, { strict: false });
    repository = fixture.get(StorageRepository, { strict: false });
  });

  beforeEach(() => {
    waiting = [];
    s3.delete.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await prisma.fileMetadata.deleteMany({ where: { uploaded_by: UPLOADER } });
    await app.close();
  });

  const file = async (state: {
    created_at?: Date;
    linked_at?: Date;
    deleted_at?: Date;
  }) => {
    const id = randomUUID();
    await prisma.fileMetadata.create({
      data: {
        id,
        key: id,
        name: id,
        size: 1,
        mime_type: 'video/mp4',
        bucket: 'bucket',
        visibility: FileVisibility.private,
        uploaded_by: UPLOADER,
        ...state,
      },
    });
    return id;
  };

  const find = (id: string) =>
    prisma.fileMetadata.findUnique({ where: { id } });

  /** Saved in the API, and not delivered yet. */
  const saveLink = (id: string) => {
    const at = new Date();
    waiting.push(() => repository.link([id], at));
  };

  const removedKeys = () => s3.delete.mock.calls.map(([key]) => key as string);

  it('removes a deleted file, object and row', async () => {
    const id = await file({ deleted_at: ago(2 * HOUR) });

    await processor.process();

    expect(removedKeys()).toContain(id);
    await expect(find(id)).resolves.toBeNull();
  });

  it('delivers a waiting link before it removes anything', async () => {
    const id = await file({ deleted_at: ago(2 * HOUR) });
    saveLink(id);

    await processor.process();

    expect(removedKeys()).not.toContain(id);
    await expect(find(id)).resolves.toMatchObject({ deleted_at: null });
  });

  it('removes nothing while the API cannot deliver', async () => {
    const id = await file({ deleted_at: ago(2 * HOUR) });
    api.deliverWaitingEvents.mockRejectedValueOnce(new Error('API down'));

    await expect(processor.process()).rejects.toThrow('API down');

    expect(removedKeys()).not.toContain(id);
    await expect(find(id)).resolves.not.toBeNull();
  });

  it('gives a fresh delete an hour', async () => {
    const id = await file({ deleted_at: ago(HOUR / 2) });

    await processor.process();

    expect(removedKeys()).not.toContain(id);
    await expect(find(id)).resolves.not.toBeNull();
  });

  it('expires an unused file in one run and removes it in the next', async () => {
    const id = await file({ created_at: ago(8 * DAY) });

    await processor.process();

    expect(removedKeys()).not.toContain(id);
    await expect(repository.findById(id)).resolves.toBeNull();

    await processor.process();

    expect(removedKeys()).toContain(id);
    await expect(find(id)).resolves.toBeNull();
  });

  it('lets a save from before the expiry bring the file back', async () => {
    const id = await file({ created_at: ago(8 * DAY) });
    // The time of a save that committed only after the clean-up had passed.
    const savedAt = ago(1000);
    await processor.process();

    await repository.link([id], savedAt);
    await processor.process();

    expect(removedKeys()).not.toContain(id);
    await expect(repository.findById(id)).resolves.not.toBeNull();
  });

  it('keeps a file linked between the listing and the claim', async () => {
    const id = await file({ deleted_at: ago(2 * HOUR) });
    const claim = repository.claimForPurge.bind(repository);
    jest
      .spyOn(repository, 'claimForPurge')
      .mockImplementation(async (claimed, before) => {
        if (claimed === id) await repository.link([id], new Date());
        return claim(claimed, before);
      });

    await processor.process();

    expect(removedKeys()).not.toContain(id);
    await expect(repository.findById(id)).resolves.not.toBeNull();
  });

  it('never brings a claimed file back, and removes it after a crash', async () => {
    const id = await file({ deleted_at: ago(2 * HOUR) });
    s3.delete.mockRejectedValueOnce(new Error('s3 down'));
    await processor.process();

    await repository.link([id], new Date());

    await expect(repository.findById(id)).resolves.toBeNull();
    await processor.process();
    await expect(find(id)).resolves.toBeNull();
  });

  it('removes the row when the run stopped after the object', async () => {
    const id = await file({ deleted_at: ago(2 * HOUR) });
    jest
      .spyOn(repository, 'hardDelete')
      .mockRejectedValueOnce(new Error('crash'));
    await processor.process();
    await expect(find(id)).resolves.not.toBeNull();

    await processor.process();

    await expect(find(id)).resolves.toBeNull();
  });

  describe('claims', () => {
    const claim = (
      id: string,
      purpose: 'avatar' | 'logo' | 'course',
      at = new Date(),
    ) => repository.claim([id], { userId: UPLOADER, purpose, at });

    it('gives an unused file to one of the claims made at once', async () => {
      for (let round = 0; round < 10; round++) {
        const id = await file({});

        const results = await Promise.allSettled([
          claim(id, 'avatar'),
          claim(id, 'logo'),
          claim(id, 'course'),
        ]);

        const won = results.filter(({ status }) => status === 'fulfilled');
        expect(won).toHaveLength(1);
      }
    });

    it('can be repeated for the same purpose, and takes nothing for another', async () => {
      const id = await file({});

      await expect(claim(id, 'avatar')).resolves.toEqual([{ id, fresh: true }]);
      await expect(claim(id, 'avatar')).resolves.toEqual([
        { id, fresh: false },
      ]);
      await expect(claim(id, 'logo')).rejects.toThrow();
    });

    it('takes none of the files when one is in use', async () => {
      const [free, used] = [await file({}), await file({})];
      await claim(used, 'avatar');

      await expect(
        repository.claim([free, used], {
          userId: UPLOADER,
          purpose: 'logo',
          at: new Date(),
        }),
      ).rejects.toThrow();

      await expect(claim(free, 'course')).resolves.toEqual([
        { id: free, fresh: true },
      ]);
    });

    it('is undone by its own time, but not after a later claim', async () => {
      const id = await file({});
      const first = ago(1000);
      await claim(id, 'course', first);
      await repository.unclaim([id], { userId: UPLOADER, at: first });
      await expect(claim(id, 'logo', first)).resolves.toEqual([
        { id, fresh: true },
      ]);

      await claim(id, 'logo');
      await repository.unclaim([id], { userId: UPLOADER, at: first });

      await expect(claim(id, 'avatar')).rejects.toThrow();
    });

    it('does not bring a released file back', async () => {
      const id = await file({});
      await claim(id, 'avatar');
      await repository.release([id], new Date());

      await expect(claim(id, 'avatar')).rejects.toThrow();
    });
  });

  it('keeps a file that was released and then linked again', async () => {
    const id = await file({ linked_at: ago(3 * HOUR) });
    await repository.release([id], ago(2 * HOUR));
    saveLink(id);

    await processor.process();

    await expect(repository.findById(id)).resolves.not.toBeNull();
  });
});
