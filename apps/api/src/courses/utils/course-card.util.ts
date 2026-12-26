import type { CourseCardFacts, WithCardFacts } from '../types/catalogue.types';

export function toCourseCard<T extends WithCardFacts>({
  _count,
  lectures,
  ...course
}: T): Omit<T, keyof WithCardFacts> & CourseCardFacts {
  return {
    ...course,
    lecture_count: _count.lectures,
    has_free_demo: lectures.length > 0,
  };
}
