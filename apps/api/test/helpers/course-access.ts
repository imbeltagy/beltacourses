import { ErrorCode } from '@repo/backend/errors';
import type { CourseAccess } from '../../src/courses/access/course-access.types';
import { coursePolicy } from '../../src/courses/access/course.policy';
import type { ResourceDefinition } from '../../src/iam/access/resource-access.service';

const NOT_FOUND = {
  course: ErrorCode.COURSE_NOT_FOUND,
  module: ErrorCode.COURSE_MODULE_NOT_FOUND,
  lecture: ErrorCode.LECTURE_NOT_FOUND,
};

/** What the courses module registers, with a mocked `resolve(id, userId, of)`. */
export function courseDefinition(
  resolve: jest.Mock,
): ResourceDefinition<'courses'> {
  return {
    resolve: (id, userId, { of }) =>
      resolve(id, userId, of) as Promise<CourseAccess | null>,
    policy: coursePolicy,
    notFound: ({ of }) => NOT_FOUND[of ?? 'course'],
  };
}
