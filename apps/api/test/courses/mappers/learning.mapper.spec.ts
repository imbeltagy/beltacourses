import { LearningMapper } from '../../../src/courses/mappers/learning.mapper';
import type { OwnedCourseRow } from '../../../src/courses/types/learning.types';
import { courseRow } from '../../helpers/rows';

describe('LearningMapper', () => {
  it('maps my courses with the thumbnail, progress and next lecture', () => {
    const row = {
      ...courseRow(),
      author: null,
      academy: null,
      progress_percent: 50,
      next_lecture: { id: 'lecture-2', title: 'Two' },
    } as unknown as OwnedCourseRow;

    const { data } = LearningMapper.toMyListDto({
      data: [row],
      meta: { total: 1, page: 1, limit: 20 },
    });

    expect(data[0]).toMatchObject({
      thumbnail: { id: 'thumbnail-1' },
      progress_percent: 50,
      next_lecture: { id: 'lecture-2', title: 'Two' },
    });
    expect(data[0]).not.toHaveProperty('introduction');
  });
});
