import { ErrorCode } from '@repo/backend/errors';
import type { CourseNamesService } from '../../../../src/courses/modules/course/course-names.service';
import type { SavedCoursesRepository } from '../../../../src/courses/modules/saved/saved-courses.repository';
import { SavedCoursesService } from '../../../../src/courses/modules/saved/saved-courses.service';
import { errorWith } from '../../../helpers/error-with';
import { courseCardRow, courseRow } from '../../../helpers/rows';

describe('SavedCoursesService', () => {
  const repository = {
    isPublished: jest.fn(),
    add: jest.fn(),
    remove: jest.fn(),
    isSaved: jest.fn(),
    findIds: jest.fn(),
    findMany: jest.fn(),
  };
  const names = { author: null, academy: null };
  const service = new SavedCoursesService(
    repository as unknown as SavedCoursesRepository,
    {
      loadFor: () => Promise.resolve(() => names),
    } as unknown as CourseNamesService,
  );

  beforeEach(() => jest.resetAllMocks());

  it('saves only a published course', async () => {
    repository.isPublished.mockResolvedValue(false);

    await expect(service.add('user-1', 'course-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
    expect(repository.add).not.toHaveBeenCalled();

    repository.isPublished.mockResolvedValue(true);
    await service.add('user-1', 'course-1');
    expect(repository.add).toHaveBeenCalledWith('user-1', 'course-1');
  });

  it('removes and asks without a check', async () => {
    repository.isSaved.mockResolvedValue(true);

    await service.remove('user-1', 'course-1');

    expect(repository.remove).toHaveBeenCalledWith('user-1', 'course-1');
    await expect(service.isSaved('user-1', 'course-1')).resolves.toBe(true);
  });

  it('gives all ids at once', async () => {
    repository.findIds.mockResolvedValue(['course-1', 'course-2']);

    await expect(service.findIds('user-1')).resolves.toEqual([
      'course-1',
      'course-2',
    ]);
  });

  it('lists a page with the names', async () => {
    repository.findMany.mockResolvedValue({
      items: [courseCardRow()],
      total: 1,
    });

    await expect(
      service.list('user-1', { page: 1, limit: 20 }),
    ).resolves.toEqual({
      data: [
        { ...courseRow(), ...names, lecture_count: 3, has_free_demo: true },
      ],
      meta: { total: 1, page: 1, limit: 20 },
    });
  });
});
