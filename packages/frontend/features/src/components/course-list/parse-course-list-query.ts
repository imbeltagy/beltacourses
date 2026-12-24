import {
  COURSE_STATUSES,
  type ListCoursesQuery,
} from "../../types/api/courses";
import {
  parseListState,
  toOneOf,
  toUuid,
  type SearchParams,
} from "../../utils/list-query";

export function parseCourseListQuery(params: SearchParams): ListCoursesQuery {
  return {
    ...parseListState(params),
    status: toOneOf(COURSE_STATUSES, params.status),
    academy_id: toUuid(params.academy_id),
  };
}
