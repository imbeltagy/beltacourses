import type { CourseNamesService } from '../../../../src/courses/modules/course/course-names.service';
import type { OwnedCoursesRepository } from '../../../../src/courses/modules/owned/owned-courses.repository';
import { OwnedCoursesService } from '../../../../src/courses/modules/owned/owned-courses.service';
import type { ProgressService } from '../../../../src/courses/modules/progress/progress.service';
import { courseCardRow, courseRow } from '../../../helpers/rows';

describe('OwnedCoursesService', () => {
  const repository = { findMany: jest.fn(), isOwned: jest.fn() };
  const next_lecture = { id: 'lecture-2', title: 'Two' };
  const progress = {
    findMany: jest.fn(() =>
      Promise.resolve(() => ({ percent: 50, next_lecture })),
    ),
  };
  const names = { author: null, academy: null };
  const service = new OwnedCoursesService(
    repository as unknown as OwnedCoursesRepository,
    {
      loadFor: () => Promise.resolve(() => names),
    } as unknown as CourseNamesService,
    progress as unknown as ProgressService,
  );

  it('lists the courses with the progress and the next lecture', async () => {
    repository.findMany.mockResolvedValue({
      items: [courseCardRow()],
      total: 1,
    });

    await expect(
      service.list('user-1', { page: 1, limit: 20 }),
    ).resolves.toEqual({
      data: [
        {
          ...courseRow(),
          ...names,
          lecture_count: 3,
          has_free_demo: true,
          progress_percent: 50,
          next_lecture,
        },
      ],
      meta: { total: 1, page: 1, limit: 20 },
    });
    expect(progress.findMany).toHaveBeenCalledWith('user-1', ['course-1']);
  });

  it('says whether a course is owned', async () => {
    repository.isOwned.mockResolvedValue(true);

    await expect(service.isOwned('user-1', 'course-1')).resolves.toBe(true);
  });
});
