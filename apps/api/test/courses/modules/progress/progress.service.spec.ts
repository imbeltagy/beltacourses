import { ErrorCode } from '@repo/backend/errors';
import type { ProgressRepository } from '../../../../src/courses/modules/progress/progress.repository';
import { ProgressService } from '../../../../src/courses/modules/progress/progress.service';
import { errorWith } from '../../../helpers/error-with';

describe('ProgressService', () => {
  const repository = {
    isOwned: jest.fn(),
    openReached: jest.fn(),
    complete: jest.fn(),
  };
  const service = new ProgressService(
    repository as unknown as ProgressRepository,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    repository.isOwned.mockResolvedValue(true);
    repository.openReached.mockResolvedValue({
      steps: [
        { id: 'a', course_id: 'course-1', title: 'A', is_demo: false },
        { id: 'x', course_id: 'course-2', title: 'X', is_demo: false },
      ],
      rows: [
        {
          lecture_id: 'a',
          course_id: 'course-1',
          completed_at: new Date(),
        },
      ],
    });
  });

  it('counts each course of a list alone', async () => {
    const progressIn = await service.findMany('user-1', [
      'course-1',
      'course-2',
    ]);

    expect(progressIn('course-1').percent).toBe(100);
    expect(progressIn('course-2').percent).toBe(0);
  });

  it('completes, answering with the new progress', async () => {
    await expect(
      service.complete('user-1', 'course-1', 'a'),
    ).resolves.toMatchObject({ percent: 100 });

    expect(repository.complete).toHaveBeenCalledWith({
      user_id: 'user-1',
      course_id: 'course-1',
      lecture_id: 'a',
    });
  });

  it.each([
    ['reading', () => service.findForOwner('user-1', 'course-1')],
    ['completing', () => service.complete('user-1', 'course-1', 'a')],
  ])('refuses %s without owning the course', async (_, act) => {
    repository.isOwned.mockResolvedValue(false);

    await expect(act()).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
    expect(repository.complete).not.toHaveBeenCalled();
  });
});
