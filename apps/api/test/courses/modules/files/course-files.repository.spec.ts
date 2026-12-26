import { ErrorCode } from '@repo/backend/errors';
import type { Prisma } from '../../../../src/courses/prisma/generated/client';
import {
  assertUnused,
  replaceFile,
  replaceImages,
  saveFileEvents,
} from '../../../../src/courses/modules/files/course-files.repository';
import { lockFiles } from '../../../../src/utils/lock-files.util';
import { errorWith } from '../../../helpers/error-with';

describe('course files', () => {
  let tables: {
    course: { findMany: jest.Mock };
    lecture: { findMany: jest.Mock };
    courseFile: {
      findMany: jest.Mock;
      deleteMany: jest.Mock;
      createMany: jest.Mock;
    };
    outboxEvent: { createMany: jest.Mock };
    $executeRaw: jest.Mock;
  };
  let tx: Prisma.TransactionClient;

  beforeEach(() => {
    const empty = () => jest.fn().mockResolvedValue([]);
    tables = {
      course: { findMany: empty() },
      lecture: { findMany: empty() },
      courseFile: {
        findMany: empty(),
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      outboxEvent: { createMany: jest.fn() },
      $executeRaw: jest.fn(),
    };
    tx = tables as unknown as Prisma.TransactionClient;
  });

  describe('replaceFile', () => {
    it.each([
      ['left out', 'a', undefined, [], []],
      ['unchanged', 'a', 'a', [], []],
      ['new', null, 'b', ['b'], []],
      ['replaced', 'a', 'b', ['b'], ['a']],
      ['removed', 'a', null, [], ['a']],
      ['removed when there is none', null, null, [], []],
    ])('%s', (_, current, next, added, dropped) => {
      expect(replaceFile(current, next)).toEqual({ added, dropped });
    });
  });

  it('locks each file once, in one order', async () => {
    await lockFiles(tx, ['b', 'a', 'b']);

    const ids = tables.$executeRaw.mock.calls.map(
      ([, id]: [unknown, string]) => id,
    );
    expect(ids).toEqual(['a', 'b']);
  });

  describe('assertUnused', () => {
    it('passes for new files', async () => {
      await expect(assertUnused(tx, ['a'])).resolves.toBeUndefined();
    });

    it.each([
      ['a thumbnail', 'course', { thumbnail_id: 'a', intro_video_id: null }],
      ['an intro video', 'course', { thumbnail_id: 'x', intro_video_id: 'a' }],
      ['a lecture video', 'lecture', { video_id: 'a' }],
      ['an image in a text', 'courseFile', { file_id: 'a' }],
    ] as const)('refuses %s', async (_, table, row) => {
      tables[table].findMany.mockResolvedValue([row]);

      await expect(assertUnused(tx, ['a'])).rejects.toThrow(
        errorWith(ErrorCode.FILE_ALREADY_USED),
      );
    });
  });

  describe('replaceImages', () => {
    const owner = { course_id: 'course-1', lecture_id: 'lecture-1' };
    const saved = (file_id: string, lecture_id: string | null) => ({
      id: `row-${file_id}-${lecture_id}`,
      file_id,
      url: `url-${file_id}`,
      course_id: 'course-1',
      lecture_id,
    });

    it('adds an upload, keeps what stays and drops what is gone', async () => {
      tables.courseFile.findMany.mockResolvedValue([
        saved('kept', 'lecture-1'),
        saved('gone', 'lecture-1'),
        saved('elsewhere', null),
      ]);

      await expect(
        replaceImages(tx, owner, {
          urls: ['url-kept', 'url-new'],
          uploads: [{ id: 'new', url: 'url-new' }],
        }),
      ).resolves.toEqual({ added: ['new'], dropped: ['gone'] });
      expect(tables.courseFile.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: ['row-gone-lecture-1'] } },
      });
      expect(tables.courseFile.createMany).toHaveBeenCalledWith({
        data: [{ ...owner, url: 'url-new', file_id: 'new' }],
      });
    });

    it('accepts an image of another text of the course', async () => {
      tables.courseFile.findMany.mockResolvedValue([saved('shared', null)]);

      await expect(
        replaceImages(tx, owner, { urls: ['url-shared'], uploads: [] }),
      ).resolves.toEqual({ added: ['shared'], dropped: [] });
    });

    it('refuses any other image', async () => {
      await expect(
        replaceImages(tx, owner, { urls: ['https://evil'], uploads: [] }),
      ).rejects.toThrow(errorWith(ErrorCode.INVALID_CONTENT_IMAGE));
      expect(tables.courseFile.createMany).not.toHaveBeenCalled();
    });
  });

  describe('saveFileEvents', () => {
    const events = () =>
      (
        tables.outboxEvent.createMany.mock.calls as [
          [{ data: { name: string; payload: object }[] }],
        ]
      )[0][0].data.map(({ name, payload }) => ({ name, payload }));

    it('links the new files and releases those nothing uses any more', async () => {
      tables.courseFile.findMany.mockResolvedValue([{ file_id: 'used' }]);

      await saveFileEvents(tx, [
        { added: ['a'], dropped: ['used'] },
        { added: ['a', 'b'], dropped: ['unused'] },
      ]);

      expect(events()).toEqual([
        { name: 'files.linked', payload: { file_ids: ['a', 'b'] } },
        { name: 'files.released', payload: { file_ids: ['unused'] } },
      ]);
    });

    it('reports nothing when no file changed', async () => {
      await saveFileEvents(tx, [{ added: [], dropped: [] }]);

      expect(events()).toEqual([]);
    });
  });
});
