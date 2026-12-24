import type { Prisma } from '@repo/db';
import type { CompletionRow, Step } from './progress.util';

// Functions, not a provider: the access resolver needs them too.

/** The lectures of the courses, each course's in order. */
export function findCourseSteps(
  client: Prisma.TransactionClient,
  courseIds: string[],
): Promise<(Step & { course_id: string })[]> {
  return client.lecture.findMany({
    where: { course_id: { in: courseIds } },
    select: { id: true, course_id: true, title: true, is_demo: true },
    orderBy: [{ module: { position: 'asc' } }, { position: 'asc' }],
  });
}

export function findCompletionRows(
  client: Prisma.TransactionClient,
  user_id: string,
  courseIds: string[],
): Promise<(CompletionRow & { course_id: string })[]> {
  return client.lectureCompletion.findMany({
    where: { user_id, course_id: { in: courseIds } },
    select: { lecture_id: true, course_id: true, completed_at: true },
  });
}
