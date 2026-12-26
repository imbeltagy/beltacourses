import { PurchaseStatus } from '../../../src/purchases/prisma/generated/enums';
import { LearningMapper } from '../../../src/courses/mappers/learning.mapper';
import type { OwnedCourseRow } from '../../../src/courses/types/learning.types';
import { courseRow } from '../../helpers/rows';

describe('LearningMapper', () => {
  it('maps the saved ids and what a viewer bought', () => {
    const purchase = {
      id: 'purchase-1',
      status: PurchaseStatus.completed,
      completed_at: new Date(),
    };
    const viewer = { saved: true, owned: true, can_watch: true, purchase };

    expect(LearningMapper.toSavedIdsDto(['course-1'])).toEqual({
      course_ids: ['course-1'],
    });
    expect(LearningMapper.toViewerDto(viewer)).toEqual(viewer);
    expect(
      LearningMapper.toViewerDto({ ...viewer, purchase: null }).purchase,
    ).toBeNull();
  });

  it('maps my courses with the thumbnail, progress and next lecture', () => {
    const row = {
      ...courseRow(),
      author: null,
      academy: null,
      lecture_count: 3,
      has_free_demo: false,
      progress_percent: 50,
      next_lecture: { id: 'lecture-2', title: 'Two' },
    } as unknown as OwnedCourseRow;

    const { data } = LearningMapper.toMyListDto({
      data: [row],
      meta: { total: 1, page: 1, limit: 20 },
    });

    expect(data[0]).toMatchObject({
      thumbnail: { id: 'thumbnail-1' },
      lecture_count: 3,
      has_free_demo: false,
      progress_percent: 50,
      next_lecture: { id: 'lecture-2', title: 'Two' },
    });
    expect(data[0]).not.toHaveProperty('introduction');
  });
});
