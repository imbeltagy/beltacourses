import { ErrorCode } from '@repo/backend/errors';
import {
  CourseStatus,
  type Prisma,
} from '../../../../src/courses/prisma/generated/client';
import {
  assertStillPublishable,
  findLectureState,
} from '../../../../src/courses/modules/publishing/lecture-state.queries';
import { errorWith } from '../../../helpers/error-with';

const txWith = (count: number, contents: string[]) => {
  const lecture = {
    count: jest.fn().mockResolvedValue(count),
    findMany: jest
      .fn()
      .mockResolvedValue(
        contents.map((content, i) => ({ id: `lecture-${i}`, content })),
      ),
  };
  return { lecture } as unknown as Prisma.TransactionClient;
};

describe('findLectureState', () => {
  it('counts the lectures and names the empty ones', async () => {
    await expect(
      findLectureState(txWith(3, ['text', '  ']), 'course-1'),
    ).resolves.toEqual({ count: 3, empty_ids: ['lecture-1'] });
  });
});

describe('assertStillPublishable', () => {
  it.each([CourseStatus.draft, CourseStatus.closed])(
    'lets a %s course lose anything',
    async (status) => {
      await expect(
        assertStillPublishable(txWith(0, []), 'course-1', status),
      ).resolves.toBeUndefined();
    },
  );

  it.each([
    ['its last lecture', 0, []],
    ['the content of a lecture', 1, ['']],
  ])('refuses a published course losing %s', async (_, count, contents) => {
    await expect(
      assertStillPublishable(
        txWith(count, contents),
        'course-1',
        CourseStatus.published,
      ),
    ).rejects.toThrow(errorWith(ErrorCode.PUBLISHED_COURSE_INCOMPLETE));
  });

  it('accepts a complete published course', async () => {
    await expect(
      assertStillPublishable(txWith(1, []), 'course-1', 'published'),
    ).resolves.toBeUndefined();
  });
});
