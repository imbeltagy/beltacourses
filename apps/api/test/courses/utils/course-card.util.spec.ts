import { toCourseCard } from '../../../src/courses/utils/course-card.util';
import { courseCardRow, courseRow } from '../../helpers/rows';

describe('toCourseCard', () => {
  it.each([
    ['with a demo', [{ id: 'lecture-1' }], true],
    ['without a demo', [], false],
  ])('counts the lectures of a course %s', (_, lectures, has_free_demo) => {
    expect(toCourseCard(courseCardRow({ lectures }))).toEqual({
      ...courseRow(),
      lecture_count: 3,
      has_free_demo,
    });
  });
});
